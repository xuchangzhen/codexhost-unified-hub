import { spawn } from "node:child_process";
import os from "node:os";
import path from "node:path";

const IDLE_TTL_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 30_000;
const WIN_CMD_SHIMS = new Set(["npx", "npm", "pnpm", "yarn", "corepack"]);

function quoteWindowsCmdArg(arg) {
  const str = String(arg ?? "");
  if (str === "") return '""';
  if (!/[\s"&|<>^()%!]/u.test(str)) return str;
  return `"${str.replace(/"/gu, '""')}"`;
}

function resolveSpawnInvocation(command, args) {
  if (process.platform !== "win32") {
    return { command, args, extraOptions: {} };
  }
  const base = path.win32.basename(String(command || "")).toLowerCase();
  const needsCmdShell = /\.(?:cmd|bat)$/iu.test(base) || WIN_CMD_SHIMS.has(base);
  if (!needsCmdShell) {
    return { command, args, extraOptions: { windowsHide: true } };
  }
  const cmdLine = [command, ...args].map(quoteWindowsCmdArg).join(" ");
  return {
    command: process.env.ComSpec || "cmd.exe",
    args: ["/d", "/s", "/c", `"${cmdLine}"`],
    extraOptions: { windowsHide: true, windowsVerbatimArguments: true },
  };
}

function terminateProcess(proc) {
  if (process.platform === "win32") {
    proc.kill();
  } else {
    proc.kill("SIGTERM");
  }
}

/**
 * On-demand local stdio MCP executor for Remote MCP Bridge.
 * Spawns a local device-exclusive MCP server only when invoked remotely, reuses it
 * across requests, and shuts it down automatically after 5 minutes of inactivity.
 */
export class RemoteMcpExecutor {
  #processes = new Map(); // serverName -> { proc, pending, buffer, idleTimer, nextId, initialized }
  #resolveServerSpec;
  #log;

  constructor({ resolveServerSpec, log = () => {} }) {
    this.#resolveServerSpec = resolveServerSpec;
    this.#log = log;
  }

  async handleJsonRpc(serverName, rpcRequest) {
    const spec = await this.#resolveServerSpec(serverName);
    if (!spec) {
      return {
        jsonrpc: "2.0",
        id: rpcRequest?.id ?? null,
        error: { code: -32601, message: `Remote MCP server not found or not bridged: ${serverName}` },
      };
    }

    // If the underlying MCP server is HTTP/SSE, forward directly via fetch
    if (spec.url) {
      const resp = await fetch(spec.url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
        },
        body: JSON.stringify(rpcRequest),
      });
      const text = await resp.text();
      try {
        return JSON.parse(text);
      } catch {
        return {
          jsonrpc: "2.0",
          id: rpcRequest?.id ?? null,
          error: { code: -32000, message: `Upstream HTTP MCP returned HTTP ${resp.status}` },
        };
      }
    }

    if (!spec.command) {
      return {
        jsonrpc: "2.0",
        id: rpcRequest?.id ?? null,
        error: { code: -32602, message: `MCP server ${serverName} has no executable command` },
      };
    }

    const session = this.#ensureProcess(serverName, spec);
    this.#touchIdleTimer(serverName, session);

    // Notifications (no id) are forwarded fire-and-forget
    if (rpcRequest.id === undefined) {
      session.proc.stdin.write(JSON.stringify(rpcRequest) + "\n");
      return { ok: true, notification: true };
    }

    const internalId = ++session.nextId;
    const forwarded = { ...rpcRequest, id: internalId };
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        session.pending.delete(internalId);
        reject(new Error(`MCP server ${serverName} request timed out`));
      }, REQUEST_TIMEOUT_MS);

      session.pending.set(internalId, {
        originalId: rpcRequest.id,
        resolve: (msg) => {
          clearTimeout(timer);
          resolve(msg);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        },
      });

      session.proc.stdin.write(JSON.stringify(forwarded) + "\n");
    });
  }

  #ensureProcess(serverName, spec) {
    const existing = this.#processes.get(serverName);
    if (existing && !existing.proc.killed && existing.proc.exitCode === null) {
      return existing;
    }

    const invocation = resolveSpawnInvocation(spec.command, spec.args ?? []);
    const proc = spawn(invocation.command, invocation.args, {
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env, ...(spec.safeEnv ?? {}) },
      cwd: spec.cwd || os.homedir(),
      ...invocation.extraOptions,
    });

    const session = {
      proc,
      pending: new Map(),
      buffer: "",
      idleTimer: null,
      nextId: 0,
    };

    proc.stdout.setEncoding("utf8");
    proc.stdout.on("data", (chunk) => {
      session.buffer += chunk;
      let nl;
      while ((nl = session.buffer.indexOf("\n")) !== -1) {
        const line = session.buffer.slice(0, nl).trim();
        session.buffer = session.buffer.slice(nl + 1);
        if (!line) continue;
        let msg;
        try {
          msg = JSON.parse(line);
        } catch {
          continue;
        }
        if (msg.id !== undefined && session.pending.has(msg.id)) {
          const entry = session.pending.get(msg.id);
          session.pending.delete(msg.id);
          entry.resolve({ ...msg, id: entry.originalId });
        }
      }
    });

    proc.on("exit", (code) => {
      for (const entry of session.pending.values()) {
        entry.reject(new Error(`MCP server ${serverName} exited (code=${code})`));
      }
      session.pending.clear();
      if (session.idleTimer) clearTimeout(session.idleTimer);
      this.#processes.delete(serverName);
    });

    proc.on("error", (err) => {
      this.#log("warn", `Remote MCP ${serverName} error: ${err.message}`);
      for (const entry of session.pending.values()) {
        entry.reject(err);
      }
      session.pending.clear();
    });

    this.#processes.set(serverName, session);
    return session;
  }

  #touchIdleTimer(serverName, session) {
    if (session.idleTimer) clearTimeout(session.idleTimer);
    session.idleTimer = setTimeout(() => {
      try {
        terminateProcess(session.proc);
      } catch {
        // ignore
      }
      this.#processes.delete(serverName);
    }, IDLE_TTL_MS);
    session.idleTimer.unref();
  }

  closeAll() {
    for (const [, session] of this.#processes) {
      if (session.idleTimer) clearTimeout(session.idleTimer);
      try {
        terminateProcess(session.proc);
      } catch {
        // ignore
      }
    }
    this.#processes.clear();
  }
}
