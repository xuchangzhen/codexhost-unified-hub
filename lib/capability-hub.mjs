import fs from "node:fs";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  applyCapabilitiesToLocalAgents,
  classifyMcpPortability,
  discoverLocalCapabilities,
  readDirectoryBundle,
  sha256Text,
  writeDirectoryBundle,
} from "./adapters.mjs";
import { atomicWriteJson } from "./fs-safe.mjs";
import { loadSkillOverrides, mergeRemoteSkillOverrides } from "./skill-categories.mjs";

const execFileAsync = promisify(execFile);

/**
 * Resolve an HTTP(S) base URL for a paired CodexHost Peer, supporting both direct
 * HTTP/HTTPS peers AND CodexHost SSH Peers (`ssh://user@host:22`).
 * For SSH Peers, prefers CodexHost's active local `-L 127.0.0.1:<port>:127.0.0.1:<remotePort>`
 * tunnel, falling back to `http://<sshHost>:<remotePort || 4400>`.
 */
export async function resolvePeerHttpOrigin(peer) {
  if (!peer || typeof peer.origin !== "string") return null;
  const raw = peer.origin.trim().replace(/\/$/u, "");
  if (/^https?:\/\//iu.test(raw)) return raw;

  if (/^ssh:\/\//iu.test(raw)) {
    let sshHost = peer.ssh?.host || "";
    const remotePort = Number(peer.ssh?.remotePort) || 4400;
    if (!sshHost) {
      try {
        const u = new URL(raw);
        sshHost = u.hostname;
      } catch {
        const m = /^ssh:\/\/(?:[^@]+@)?([^:/]+)/iu.exec(raw);
        sshHost = m?.[1] || "";
      }
    }
    if (!sshHost) return null;

    if (peer.ssh?.localPort) {
      return `http://127.0.0.1:${peer.ssh.localPort}`;
    }

    // Try discovering CodexHost's active managed SSH local forward tunnel on POSIX hosts
    if (process.platform !== "win32") {
      try {
        const { stdout } = await execFileAsync("ps", ["-ax", "-o", "args"], { timeout: 2_000 });
        const escapedHost = sshHost.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
        const tunnelRe = new RegExp(
          `-L\\s+(?:127\\.0\\.0\\.1:)?(\\d+):127\\.0\\.0\\.1:${remotePort}\\b.*${escapedHost}`,
          "u",
        );
        for (const line of stdout.split(/\r?\n/u)) {
          const m = tunnelRe.exec(line);
          if (m?.[1]) {
            return `http://127.0.0.1:${m[1]}`;
          }
        }
      } catch {
        // Fall back to direct LAN/VPN HTTP origin
      }
    }
    return `http://${sshHost}:${remotePort}`;
  }

  return null;
}

async function optionalReadJson(p, fallback = null) {
  try {
    return JSON.parse(await readFile(p, "utf8"));
  } catch {
    return fallback;
  }
}

/**
 * Unified Cross-Device & Cross-Agent Global Capability Hub.
 *
 * Manages discovery, canonical storage, conflict preservation, local cross-Agent
 * distribution, paired-Peer synchronization, and Remote MCP Bridge registration for:
 * Skills, MCP Servers, Rules, Hooks, Plugins, and CodexHost Roles.
 */
export class CapabilityHub {
  #config;
  #hubDir;
  #registryPath;
  #storeDir;
  #conflictsDir;
  #bridgeScriptPath;
  #log;
  #watchers = [];
  #nodeIdentity = null;

  constructor(options) {
    this.#config = options.config;
    this.#hubDir = path.join(this.#config.codexHostDataDir, "capability-hub");
    this.#registryPath = path.join(this.#hubDir, "registry.json");
    this.#storeDir = path.join(this.#hubDir, "store");
    this.#conflictsDir = path.join(this.#hubDir, "conflicts");
    this.#bridgeScriptPath = options.bridgeScriptPath ?? null;
    this.#log = options.log ?? (() => {});
  }

  get hubDir() {
    return this.#hubDir;
  }

  async getLocalIdentity() {
    if (this.#nodeIdentity) return this.#nodeIdentity;
    const nodeFile = path.join(this.#config.codexHostDataDir, "web", "node-identity-v1.json");
    const parsed = await optionalReadJson(nodeFile, {});
    this.#nodeIdentity = {
      deviceId: parsed?.nodeId || os.hostname(),
      deviceName: os.hostname(),
      platform: process.platform,
    };
    return this.#nodeIdentity;
  }

  async loadPeers() {
    const peersFile = path.join(this.#config.codexHostDataDir, "web", "remote-peers-v1.json");
    const list = await optionalReadJson(peersFile, []);
    return Array.isArray(list) ? list.filter((p) => p && p.enabled !== false && p.origin && p.token) : [];
  }

  async loadProjectPaths() {
    const map = await optionalReadJson(this.#config.projectsMapPath, null);
    const paths = new Set();
    if (Array.isArray(map?.projects)) {
      for (const p of map.projects) {
        for (const fp of p.folderPaths ?? []) paths.add(fp);
      }
    }
    return [...paths];
  }

  async loadRegistry() {
    const loaded = await optionalReadJson(this.#registryPath, null);
    if (loaded && loaded.version === 1 && loaded.items && typeof loaded.items === "object") {
      return loaded;
    }
    const id = await this.getLocalIdentity();
    return {
      version: 1,
      deviceId: id.deviceId,
      deviceName: id.deviceName,
      platform: id.platform,
      detectedAgents: [],
      lastScanAt: null,
      lastPeerSyncAt: null,
      peers: {},
      items: {},
      conflicts: [],
    };
  }

  async saveRegistry(registry) {
    await atomicWriteJson(this.#registryPath, registry);
  }

  async #persistCanonicalPayload(item) {
    if (item.type === "skill" && item.bundle?.files) {
      const dst = path.join(this.#storeDir, "skills", item.name);
      await writeDirectoryBundle(dst, item.bundle.files);
    } else if (item.type === "role" && typeof item.content === "string") {
      const slug = item.slug || item.id.replace(/^role:/u, "");
      const dst = path.join(this.#storeDir, "roles", `${slug}.md`);
      await mkdir(path.dirname(dst), { recursive: true, mode: 0o700 });
      await writeFile(dst, item.content, { mode: 0o600 });
    } else if (item.type === "rule" && typeof item.content === "string") {
      const safeName = item.id.replace(/^rule:/u, "").replace(/[^a-zA-Z0-9._-]/gu, "_");
      const dst = path.join(this.#storeDir, "rules", `${safeName}.md`);
      await mkdir(path.dirname(dst), { recursive: true, mode: 0o700 });
      await writeFile(dst, item.content, { mode: 0o600 });
    }
  }

  async #recordConflictBackup(id, localPayload, remoteItem) {
    await mkdir(this.#conflictsDir, { recursive: true, mode: 0o700 });
    const stamp = new Date().toISOString().replaceAll(":", "-").replace(/\.\d+Z$/u, "Z");
    const safeId = id.replace(/[^a-zA-Z0-9._-]/gu, "_");
    const file = path.join(this.#conflictsDir, `${safeId}-${stamp}.json`);
    await writeFile(
      file,
      JSON.stringify({ id, recordedAt: new Date().toISOString(), local: localPayload, remote: remoteItem }, null, 2),
      { mode: 0o600 },
    );
    return file;
  }

  /**
   * Discover local capabilities, merge into canonical Hub store, and distribute across local Agents.
   */
  async scanAndDistribute() {
    const identity = await this.getLocalIdentity();
    const projectPaths = await this.loadProjectPaths();
    const registry = await this.loadRegistry();

    const { discovered, detectedAgents } = await discoverLocalCapabilities({
      home: this.#config.home,
      codexHostDataDir: this.#config.codexHostDataDir,
      geminiConfigDir: this.#config.geminiConfigDir,
      projectPaths,
      deviceId: identity.deviceId,
      deviceName: identity.deviceName,
    });

    registry.deviceId = identity.deviceId;
    registry.deviceName = identity.deviceName;
    registry.platform = identity.platform;
    registry.detectedAgents = detectedAgents;

    // Deduplicate discovered items by id (prefer enabled / direct user skill over plugin-extracted if same hash)
    const byId = new Map();
    for (const item of discovered) {
      const existing = byId.get(item.id);
      if (!existing) {
        byId.set(item.id, item);
      } else {
        // Track all agents where this capability was spotted
        existing.observedInAgents = [...new Set([...(existing.observedInAgents ?? [existing.sourceAgent]), item.sourceAgent])];
        if (!existing.enabled && item.enabled) {
          item.observedInAgents = existing.observedInAgents;
          byId.set(item.id, item);
        }
      }
    }

    let added = 0;
    let updated = 0;

    for (const [id, item] of byId.entries()) {
      const prev = registry.items[id];
      const observedInAgents = item.observedInAgents ?? [item.sourceAgent];

      if (!prev) {
        await this.#persistCanonicalPayload(item);
        const { bundle, content, ...meta } = item;
        registry.items[id] = {
          ...meta,
          observedInAgents,
          syncStatus: item.scope === "global" ? "synced-local" : "local-only",
          userOverrideScope: false,
          userOverrideEnabled: false,
          remoteBridgeEnabled: false,
          revision: 1,
        };
        added += 1;
      } else {
        // Respect explicit user overrides of `enabled`, `scope`, `targetAgents`, `remoteBridgeEnabled`
        const effectiveScope = prev.userOverrideScope ? prev.scope : prev.scope || item.scope;
        const effectiveEnabled = prev.userOverrideEnabled ? prev.enabled : prev.enabled;
        const hashChanged = prev.contentHash !== item.contentHash;

        // Only overwrite canonical store from local disk if the local copy belongs to this device
        // or is strictly newer than the last synced version
        if (hashChanged && Date.parse(item.updatedAt) >= Date.parse(prev.updatedAt || 0)) {
          await this.#persistCanonicalPayload(item);
          updated += 1;
        }

        const { bundle, content, ...meta } = item;
        registry.items[id] = {
          ...prev,
          ...meta,
          scope: effectiveScope,
          enabled: effectiveEnabled,
          targetAgents: prev.targetAgents ?? item.targetAgents,
          targetDevices: prev.targetDevices ?? item.targetDevices,
          remoteBridgeEnabled: prev.remoteBridgeEnabled === true,
          userOverrideScope: prev.userOverrideScope === true,
          userOverrideEnabled: prev.userOverrideEnabled === true,
          observedInAgents: [...new Set([...(prev.observedInAgents ?? []), ...observedInAgents])],
          revision: hashChanged ? (prev.revision ?? 1) + 1 : prev.revision ?? 1,
        };
      }
    }

    const applied = await applyCapabilitiesToLocalAgents({
      items: Object.values(registry.items),
      storeDir: this.#storeDir,
      home: this.#config.home,
      codexHostDataDir: this.#config.codexHostDataDir,
      geminiConfigDir: this.#config.geminiConfigDir,
      bridgeScriptPath: this.#bridgeScriptPath,
      deviceId: identity.deviceId,
    });

    registry.lastScanAt = new Date().toISOString();
    await this.saveRegistry(registry);

    return {
      deviceId: identity.deviceId,
      deviceName: identity.deviceName,
      detectedAgents,
      totalItems: Object.keys(registry.items).length,
      added,
      updated,
      applied,
    };
  }

  /**
   * Exchange capability manifests with all enabled paired CodexHost Peers over `/hub/api/sync/*`.
   * Pulls missing or newer global capabilities, records remote device-exclusive capabilities
   * (including bridgeable Remote MCPs!), and distributes synced capabilities across local Agents.
   */
  async syncWithPeers() {
    const identity = await this.getLocalIdentity();
    const peers = await this.loadPeers();
    const registry = await this.loadRegistry();

    const report = {
      peersChecked: peers.length,
      peersOnline: 0,
      pulled: [],
      conflicts: [],
      remoteDeviceCatalog: 0,
      errors: [],
    };

    for (const peer of peers) {
      const base = await resolvePeerHttpOrigin(peer);
      if (!base) {
        report.errors.push(`${peer.name}: unsupported peer origin ${peer.origin}`);
        continue;
      }
      try {
        const resp = await fetch(`${base}/hub/api/sync/manifest`, {
          headers: { authorization: `Bearer ${peer.token}` },
          signal: AbortSignal.timeout(8_000),
        });
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status}`);
        }
        const manifest = await resp.json();
        report.peersOnline += 1;
        registry.peers[peer.peerId] = {
          peerId: peer.peerId,
          nodeId: manifest.deviceId || peer.nodeId,
          name: peer.name || manifest.deviceName,
          platform: manifest.platform || "unknown",
          detectedAgents: manifest.detectedAgents ?? [],
          online: true,
          lastSyncAt: new Date().toISOString(),
          itemCount: Array.isArray(manifest.items) ? manifest.items.length : 0,
        };

        if (manifest.skillOverrides) {
          await mergeRemoteSkillOverrides(this.#config.home, this.#hubDir, manifest.skillOverrides);
        }

        for (const remoteItem of manifest.items ?? []) {
          if (!remoteItem || typeof remoteItem.id !== "string") continue;

          // Global portable capabilities -> pull & merge into local canonical store!
          if (remoteItem.scope === "global" && remoteItem.portable) {
            const local = registry.items[remoteItem.id];
            const remoteTime = Date.parse(remoteItem.updatedAt || 0);
            const localTime = Date.parse(local?.updatedAt || 0);

            const needsPull =
              !local ||
              (local.contentHash !== remoteItem.contentHash && remoteTime > localTime) ||
              (local.deleted !== true && remoteItem.deleted === true && remoteTime > localTime);

            if (
              local &&
              local.contentHash !== remoteItem.contentHash &&
              local.sourceDeviceId === identity.deviceId &&
              remoteItem.sourceDeviceId !== identity.deviceId &&
              Math.abs(remoteTime - localTime) < 60_000
            ) {
              const backupFile = await this.#recordConflictBackup(remoteItem.id, local, remoteItem);
              const conflict = {
                id: remoteItem.id,
                name: remoteItem.name,
                detectedAt: new Date().toISOString(),
                backupFile,
                resolution: remoteTime >= localTime ? "remote-wins" : "local-wins",
              };
              registry.conflicts = [...(registry.conflicts ?? []).slice(-19), conflict];
              report.conflicts.push(conflict);
            }

            if (needsPull) {
              const bundleResp = await fetch(
                `${base}/hub/api/sync/bundle/${encodeURIComponent(remoteItem.id)}`,
                {
                  headers: { authorization: `Bearer ${peer.token}` },
                  signal: AbortSignal.timeout(15_000),
                },
              );
              if (!bundleResp.ok) continue;
              const payload = await bundleResp.json();
              await this.#persistCanonicalPayload({ ...remoteItem, ...payload });
              registry.items[remoteItem.id] = {
                ...remoteItem,
                syncStatus: "synced-peer",
                syncedFromPeerId: peer.peerId,
                syncedFromDevice: peer.name || manifest.deviceName,
              };
              report.pulled.push({
                id: remoteItem.id,
                type: remoteItem.type,
                name: remoteItem.name,
                from: peer.name,
              });
            } else if (local && local.contentHash === remoteItem.contentHash) {
              local.syncStatus = "synced-mesh";
            }
          } else if (remoteItem.bridgeableRemoteMcp) {
            // Mirror device-exclusive MCP metadata so UI can enable 1-click Remote MCP Bridge!
            const remoteKey = `remote-mcp:${peer.peerId}:${remoteItem.name}`;
            const prev = registry.items[remoteKey];
            registry.items[remoteKey] = {
              ...remoteItem,
              id: remoteKey,
              scope: "device",
              peerIdForRemote: peer.peerId,
              sourceDeviceId: manifest.deviceId || peer.nodeId,
              sourceDeviceName: peer.name || manifest.deviceName,
              remoteBridgeEnabled: prev?.remoteBridgeEnabled === true,
              enabled: prev?.enabled ?? true,
              syncStatus: prev?.remoteBridgeEnabled ? "remote-bridged" : "remote-available",
            };
            report.remoteDeviceCatalog += 1;
          }
        }
      } catch (err) {
        registry.peers[peer.peerId] = {
          ...(registry.peers[peer.peerId] ?? { peerId: peer.peerId, name: peer.name }),
          online: false,
          lastError: err instanceof Error ? err.message : String(err),
          lastAttemptAt: new Date().toISOString(),
        };
        report.errors.push(`${peer.name}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    // Re-distribute any newly pulled capabilities or remote MCP bridges locally
    const applied = await applyCapabilitiesToLocalAgents({
      items: Object.values(registry.items),
      storeDir: this.#storeDir,
      home: this.#config.home,
      codexHostDataDir: this.#config.codexHostDataDir,
      geminiConfigDir: this.#config.geminiConfigDir,
      bridgeScriptPath: this.#bridgeScriptPath,
      deviceId: identity.deviceId,
    });

    registry.lastPeerSyncAt = new Date().toISOString();
    await this.saveRegistry(registry);

    return { ...report, applied };
  }

  /**
   * Full sync pass (local discovery + cross-Agent distribution + cross-Device peer sync).
   */
  async syncAll() {
    const local = await this.scanAndDistribute();
    const peer = await this.syncWithPeers();
    return { local, peer };
  }

  async exportManifest() {
    const registry = await this.loadRegistry();
    const skillOverrides = await loadSkillOverrides(this.#config.home, this.#hubDir);
    return {
      version: 1,
      deviceId: registry.deviceId,
      deviceName: registry.deviceName,
      platform: registry.platform,
      detectedAgents: registry.detectedAgents,
      generatedAt: new Date().toISOString(),
      skillOverrides,
      items: Object.values(registry.items).filter((i) => !i.id.startsWith("remote-mcp:")),
    };
  }

  async exportBundle(id) {
    const registry = await this.loadRegistry();
    const item = registry.items[id];
    if (!item) return null;

    if (item.type === "skill") {
      const dir = path.join(this.#storeDir, "skills", item.name);
      const bundle = await readDirectoryBundle(dir);
      return { id, type: "skill", name: item.name, bundle };
    }
    if (item.type === "role") {
      const slug = item.slug || id.replace(/^role:/u, "");
      const content = await readFile(path.join(this.#storeDir, "roles", `${slug}.md`), "utf8").catch(() => "");
      return { id, type: "role", slug, content };
    }
    if (item.type === "rule") {
      const safeName = id.replace(/^rule:/u, "").replace(/[^a-zA-Z0-9._-]/gu, "_");
      const content = await readFile(path.join(this.#storeDir, "rules", `${safeName}.md`), "utf8").catch(() => "");
      return { id, type: "rule", content };
    }
    if (item.type === "mcp") {
      return { id, type: "mcp", mcpConfig: item.mcpConfig };
    }
    return { id, type: item.type };
  }

  /**
   * Install a new capability (Skill via inline/local/GitHub URL, MCP Server, Rule, or Role).
   */
  async installCapability(input) {
    const identity = await this.getLocalIdentity();
    const registry = await this.loadRegistry();
    const type = String(input.type || "").trim();
    const scope = ["global", "project", "device", "agent"].includes(input.scope) ? input.scope : "global";

    if (type === "skill") {
      const name = String(input.name || "").trim().replace(/[^a-zA-Z0-9._-]/gu, "-");
      if (!name) throw new Error("Skill name is required");
      const targetDir = path.join(this.#storeDir, "skills", name);
      await mkdir(targetDir, { recursive: true });

      if (input.sourceType === "github" && input.sourceUrl) {
        const tmpDir = path.join(os.tmpdir(), `ch-skill-${randomBytes(4).toString("hex")}`);
        try {
          await execFileAsync("git", ["clone", "--depth", "1", input.sourceUrl, tmpDir], {
            timeout: 30_000,
            windowsHide: true,
          });
          const subDir = input.subpath ? path.join(tmpDir, input.subpath) : tmpDir;
          const bundle = await readDirectoryBundle(subDir);
          if (!bundle.files.some((f) => f.relPath === "SKILL.md")) {
            throw new Error("Repository does not contain a SKILL.md at the specified path");
          }
          await writeDirectoryBundle(targetDir, bundle.files);
        } finally {
          await rm(tmpDir, { recursive: true, force: true }).catch(() => {});
        }
      } else if (input.sourceType === "local" && input.localPath) {
        const bundle = await readDirectoryBundle(input.localPath);
        if (!bundle.files.some((f) => f.relPath === "SKILL.md")) {
          throw new Error("Local directory does not contain SKILL.md");
        }
        await writeDirectoryBundle(targetDir, bundle.files);
      } else {
        const desc = String(input.description || `${name} skill`).replaceAll("\n", " ");
        const body = String(input.content || `---\nname: ${name}\ndescription: ${desc}\n---\n\n# ${name}\n`);
        const fullMd = body.startsWith("---")
          ? body
          : `---\nname: ${name}\ndescription: ${desc}\n---\n\n${body}`;
        await writeFile(path.join(targetDir, "SKILL.md"), fullMd, "utf8");
      }

      const bundle = await readDirectoryBundle(targetDir);
      const id = `skill:${name}`;
      registry.items[id] = {
        id,
        type: "skill",
        name,
        description: input.description || `${name} skill`,
        version: input.version || "1.0.0",
        contentHash: bundle.contentHash,
        updatedAt: new Date().toISOString(),
        sourceDeviceId: identity.deviceId,
        sourceDeviceName: identity.deviceName,
        sourceAgent: "capability-hub",
        scope,
        enabled: true,
        portable: true,
        targetAgents: Array.isArray(input.targetAgents) ? input.targetAgents : ["*"],
        userOverrideScope: true,
        userOverrideEnabled: true,
        syncStatus: "synced-local",
        revision: (registry.items[id]?.revision ?? 0) + 1,
      };
    } else if (type === "mcp") {
      const name = String(input.name || "").trim().replace(/[^a-zA-Z0-9._-]/gu, "-");
      if (!name) throw new Error("MCP server name is required");
      const mcpConfig = input.url
        ? { url: String(input.url).trim(), enabled: true }
        : {
            command: String(input.command || "").trim(),
            args: Array.isArray(input.args)
              ? input.args.map(String)
              : String(input.args || "").trim()
                ? String(input.args).trim().split(/\s+/u)
                : [],
            enabled: true,
          };
      if (!mcpConfig.url && !mcpConfig.command) {
        throw new Error("MCP server requires either url or command");
      }
      const cls = classifyMcpPortability(mcpConfig);
      const id = `mcp:${name}`;
      registry.items[id] = {
        id,
        type: "mcp",
        name,
        description: input.description || (mcpConfig.url ? `Remote MCP (${mcpConfig.url})` : `Stdio MCP (${mcpConfig.command})`),
        version: "1.0.0",
        contentHash: sha256Text(JSON.stringify(mcpConfig)),
        updatedAt: new Date().toISOString(),
        sourceDeviceId: identity.deviceId,
        sourceDeviceName: identity.deviceName,
        sourceAgent: "capability-hub",
        scope: input.scope || cls.scope,
        enabled: true,
        portable: cls.portable,
        bridgeableRemoteMcp: cls.bridgeableRemoteMcp,
        targetAgents: Array.isArray(input.targetAgents) ? input.targetAgents : ["*"],
        mcpConfig,
        userOverrideScope: true,
        userOverrideEnabled: true,
        syncStatus: "synced-local",
        revision: (registry.items[id]?.revision ?? 0) + 1,
      };
    } else if (type === "role" || type === "rule") {
      const slug = String(input.name || "").trim().toLowerCase().replace(/[^a-z0-9._-]/gu, "-");
      if (!slug) throw new Error(`${type} name is required`);
      const content = String(input.content || "").trim();
      if (!content) throw new Error(`${type} content is required`);
      const id = `${type}:${slug}`;
      const item = {
        id,
        type,
        slug,
        name: input.displayName || slug,
        description: input.description || content.split(/\r?\n/u)[0].slice(0, 100),
        version: "1.0.0",
        contentHash: sha256Text(content),
        updatedAt: new Date().toISOString(),
        sourceDeviceId: identity.deviceId,
        sourceDeviceName: identity.deviceName,
        sourceAgent: "capability-hub",
        scope,
        enabled: true,
        portable: true,
        targetAgents: Array.isArray(input.targetAgents) ? input.targetAgents : ["*"],
        content,
        userOverrideScope: true,
        userOverrideEnabled: true,
        syncStatus: "synced-local",
        revision: (registry.items[id]?.revision ?? 0) + 1,
      };
      await this.#persistCanonicalPayload(item);
      delete item.content;
      registry.items[id] = item;
    } else {
      throw new Error(`Unsupported capability type: ${type}`);
    }

    await applyCapabilitiesToLocalAgents({
      items: Object.values(registry.items),
      storeDir: this.#storeDir,
      home: this.#config.home,
      codexHostDataDir: this.#config.codexHostDataDir,
      geminiConfigDir: this.#config.geminiConfigDir,
      bridgeScriptPath: this.#bridgeScriptPath,
      deviceId: identity.deviceId,
    });
    await this.saveRegistry(registry);
    return registry;
  }

  async updateCapability(id, patch) {
    const identity = await this.getLocalIdentity();
    const registry = await this.loadRegistry();
    const item = registry.items[id];
    if (!item) throw new Error(`Capability not found: ${id}`);

    if (typeof patch.enabled === "boolean") {
      item.enabled = patch.enabled;
      item.userOverrideEnabled = true;
    }
    if (typeof patch.scope === "string" && ["global", "project", "device", "agent"].includes(patch.scope)) {
      item.scope = patch.scope;
      item.userOverrideScope = true;
    }
    if (typeof patch.remoteBridgeEnabled === "boolean") {
      item.remoteBridgeEnabled = patch.remoteBridgeEnabled;
      item.syncStatus = patch.remoteBridgeEnabled ? "remote-bridged" : "remote-available";
    }
    if (Array.isArray(patch.targetAgents)) {
      item.targetAgents = patch.targetAgents;
    }
    item.updatedAt = new Date().toISOString();
    item.revision = (item.revision ?? 1) + 1;

    await applyCapabilitiesToLocalAgents({
      items: Object.values(registry.items),
      storeDir: this.#storeDir,
      home: this.#config.home,
      codexHostDataDir: this.#config.codexHostDataDir,
      geminiConfigDir: this.#config.geminiConfigDir,
      bridgeScriptPath: this.#bridgeScriptPath,
      deviceId: identity.deviceId,
    });
    await this.saveRegistry(registry);
    return item;
  }

  async uninstallCapability(id) {
    const identity = await this.getLocalIdentity();
    const registry = await this.loadRegistry();
    const item = registry.items[id];
    if (!item) throw new Error(`Capability not found: ${id}`);

    // First disable to clean up Hub-managed distributions
    item.enabled = false;
    await applyCapabilitiesToLocalAgents({
      items: Object.values(registry.items),
      storeDir: this.#storeDir,
      home: this.#config.home,
      codexHostDataDir: this.#config.codexHostDataDir,
      geminiConfigDir: this.#config.geminiConfigDir,
      bridgeScriptPath: this.#bridgeScriptPath,
      deviceId: identity.deviceId,
    });

    if (item.type === "skill") {
      await rm(path.join(this.#storeDir, "skills", item.name), { recursive: true, force: true }).catch(() => {});
    } else if (item.type === "role") {
      const slug = item.slug || id.replace(/^role:/u, "");
      await rm(path.join(this.#storeDir, "roles", `${slug}.md`), { force: true }).catch(() => {});
    } else if (item.type === "rule") {
      const safeName = id.replace(/^rule:/u, "").replace(/[^a-zA-Z0-9._-]/gu, "_");
      await rm(path.join(this.#storeDir, "rules", `${safeName}.md`), { force: true }).catch(() => {});
    }

    delete registry.items[id];
    await this.saveRegistry(registry);
    return { removed: id };
  }

  /**
   * Resolve a local device-exclusive MCP server spec for RemoteMcpExecutor.
   */
  async resolveLocalMcpServer(serverName) {
    const registry = await this.loadRegistry();
    const item = registry.items[`mcp:${serverName}`];
    if (!item || item.enabled === false) return null;
    return item.mcpConfig ?? null;
  }

  /**
   * Watch local capability directories so edits/installs auto-sync across Agents & Peers.
   */
  watch(onChange) {
    this.stopWatch();
    const dirs = [
      path.join(this.#config.geminiConfigDir, "skills"),
      path.join(this.#config.geminiConfigDir, "plugins"),
      this.#config.geminiConfigDir,
      path.join(this.#config.home, ".codex", "skills"),
      path.join(this.#config.home, ".codex"),
      path.join(this.#config.home, ".dsh", "skills"),
      path.join(this.#config.home, ".agents", "skills"),
      path.join(this.#config.codexHostDataDir, "roles"),
    ];
    for (const dir of dirs) {
      try {
        if (!fs.existsSync(dir)) continue;
        const w = fs.watch(dir, { persistent: false }, (_ev, filename) => {
          const name = typeof filename === "string" ? filename : "";
          if (name.endsWith(".tmp") || name === ".DS_Store") return;
          onChange({ source: "capability-fs.watch", dir, filename: name });
        });
        w.on("error", () => {});
        this.#watchers.push(w);
      } catch {
        // Fallback to periodic sync
      }
    }
  }

  stopWatch() {
    for (const w of this.#watchers) {
      try {
        w.close();
      } catch {
        // ignore
      }
    }
    this.#watchers = [];
  }
}
