#!/usr/bin/env node
/**
 * Local stdio MCP proxy that bridges any Agent (Antigravity, Codex, Claude, DSH)
 * to a device-exclusive MCP server running on a paired CodexHost Peer
 * via the authenticated `/hub/api/mcp/rpc` endpoint.
 *
 * Usage:
 *   node remote-mcp-bridge.mjs --peer <peerId> --server <serverName>
 */
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

async function resolvePeerBaseUrl(peer) {
  const raw = String(peer?.origin || "").trim().replace(/\/$/u, "");
  if (/^https?:\/\//iu.test(raw)) return raw;
  if (/^ssh:\/\//iu.test(raw)) {
    const remotePort = Number(peer.ssh?.remotePort) || 4400;
    let sshHost = peer.ssh?.host || "";
    if (!sshHost) {
      const m = /^ssh:\/\/(?:[^@]+@)?([^:/]+)/iu.exec(raw);
      sshHost = m?.[1] || "";
    }
    if (!sshHost) return null;
    if (peer.ssh?.localPort) {
      return `http://127.0.0.1:${peer.ssh.localPort}`;
    }
    if (process.platform !== "win32") {
      try {
        const { stdout } = await execFileAsync("ps", ["-ax", "-o", "args"], { timeout: 2_000 });
        const escaped = sshHost.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
        const re = new RegExp(`-L\\s+(?:127\\.0\\.0\\.1:)?(\\d+):127\\.0\\.0\\.1:${remotePort}\\b.*${escaped}`, "u");
        for (const line of stdout.split(/\r?\n/u)) {
          const m = re.exec(line);
          if (m?.[1]) return `http://127.0.0.1:${m[1]}`;
        }
      } catch {
        // fall back
      }
    }
    return `http://${sshHost}:${remotePort}`;
  }
  return null;
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--peer" && argv[i + 1]) out.peerId = argv[++i];
    else if (argv[i] === "--server" && argv[i + 1]) out.serverName = argv[++i];
    else if (argv[i] === "--data" && argv[i + 1]) out.dataDir = argv[++i];
  }
  return out;
}

async function resolvePeer(dataDir, peerId) {
  const file = path.join(dataDir, "web", "remote-peers-v1.json");
  const peers = JSON.parse(await readFile(file, "utf8"));
  return peers.find((p) => p.enabled !== false && (p.peerId === peerId || p.name === peerId || p.nodeId === peerId));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.peerId || !args.serverName) {
    process.stderr.write("Usage: remote-mcp-bridge.mjs --peer <peerId> --server <serverName>\n");
    process.exit(2);
  }
  const dataDir = args.dataDir || process.env.CODEXHOST_DATA_DIR || path.join(os.homedir(), ".codexhost");

  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const rawLine of rl) {
    const line = rawLine.trim();
    if (!line) continue;
    let rpcRequest;
    try {
      rpcRequest = JSON.parse(line);
    } catch {
      continue;
    }

    try {
      const peer = await resolvePeer(dataDir, args.peerId);
      if (!peer) {
        if (rpcRequest.id !== undefined) {
          process.stdout.write(
            JSON.stringify({
              jsonrpc: "2.0",
              id: rpcRequest.id,
              error: { code: -32001, message: `Paired peer not found or disabled: ${args.peerId}` },
            }) + "\n",
          );
        }
        continue;
      }

      const base = await resolvePeerBaseUrl(peer);
      if (!base) {
        throw new Error(`Unsupported peer origin: ${peer.origin}`);
      }
      const url = `${base}/hub/api/mcp/rpc`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${peer.token}`,
        },
        body: JSON.stringify({
          serverName: args.serverName,
          request: rpcRequest,
        }),
      });
      const result = await resp.json();
      if (rpcRequest.id !== undefined) {
        process.stdout.write(JSON.stringify(result) + "\n");
      }
    } catch (err) {
      if (rpcRequest.id !== undefined) {
        process.stdout.write(
          JSON.stringify({
            jsonrpc: "2.0",
            id: rpcRequest.id,
            error: {
              code: -32002,
              message: `Remote MCP bridge error: ${err instanceof Error ? err.message : String(err)}`,
            },
          }) + "\n",
        );
      }
    }
  }
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
