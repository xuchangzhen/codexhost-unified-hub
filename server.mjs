import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveConfig } from "./lib/config.mjs";
import { CapabilityHub, resolvePeerHttpOrigin } from "./lib/capability-hub.mjs";
import { RemoteMcpExecutor } from "./lib/remote-mcp-executor.mjs";
import { buildHandoffChains, readLocalSessionGraph } from "./lib/handoff-graph.mjs";
import {
  buildEnrichedSkill,
  loadSkillOverrides,
  readParsedSkillFile,
  saveSkillOverride,
  SKILL_CATEGORIES,
} from "./lib/skill-categories.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bridgeScriptPath = path.join(__dirname, "lib", "remote-mcp-bridge.mjs");

export const name = "codexhost-unified-hub";
export const inject = ["webServer"];

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(body);
}

async function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) throw new Error("Request body too large");
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString("utf8").trim();
  return text ? JSON.parse(text) : {};
}

export function apply(ctx) {
  const config = resolveConfig(process.env);
  const log = (level, msg) => {
    if (level === "warn" || level === "error") {
      console.warn(`[codexhost-unified-hub] ${msg}`);
    }
  };

  const hub = new CapabilityHub({ config, bridgeScriptPath, log });
  const mcpExecutor = new RemoteMcpExecutor({
    resolveServerSpec: (serverName) => hub.resolveLocalMcpServer(serverName),
    log,
  });

  // Trigger initial non-blocking background discovery on Web server boot
  let syncTimer = null;
  let debounceTimer = null;
  const scheduleSync = (delayMs = 2_000) => {
    if (debounceTimer) return;
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      hub.syncAll().catch((err) => log("warn", `Background capability sync error: ${err.message}`));
    }, delayMs);
    debounceTimer.unref();
  };

  async function buildUnifiedHandoffGraph(includePeers) {
    const local = await readLocalSessionGraph(config.codexHostDataDir);
    if (!includePeers) return local;

    const mergedHandoffs = { ...local.handoffs };
    const mergedThreads = { ...local.threads };
    const mergedDelegations = { ...local.delegations };
    const peerSummaries = [];

    const peers = await hub.loadPeers();
    await Promise.all(
      peers.map(async (peer) => {
        const base = await resolvePeerHttpOrigin(peer);
        if (!base) return;
        try {
          const resp = await fetch(`${base}/hub/api/handoffs?localOnly=1`, {
            headers: { authorization: `Bearer ${peer.token}` },
            signal: AbortSignal.timeout(4_000),
          });
          if (!resp.ok) return;
          const remote = await resp.json();
          const prefix = `web-remote:${peer.peerId}:`;
          peerSummaries.push({
            peerId: peer.peerId,
            name: peer.name,
            hostName: remote.hostName,
            handoffCount: Object.keys(remote.handoffs ?? {}).length,
          });
          for (const [tid, edge] of Object.entries(remote.handoffs ?? {})) {
            const remoteTid = `${prefix}${tid}`;
            const remoteSrc = `${prefix}${edge.sourceThreadId}`;
            mergedHandoffs[remoteTid] = {
              ...edge,
              targetThreadId: remoteTid,
              sourceThreadId: remoteSrc,
              peerId: peer.peerId,
              hostName: peer.name || remote.hostName,
            };
          }
          for (const [tid, meta] of Object.entries(remote.threads ?? {})) {
            mergedThreads[`${prefix}${tid}`] = {
              ...meta,
              threadId: `${prefix}${tid}`,
              peerId: peer.peerId,
              hostName: peer.name || remote.hostName,
            };
          }
          for (const [cid, del] of Object.entries(remote.delegations ?? {})) {
            mergedDelegations[`${prefix}${cid}`] = {
              ...del,
              childThreadId: `${prefix}${cid}`,
              parentThreadId: del.parentThreadId ? `${prefix}${del.parentThreadId}` : null,
              peerId: peer.peerId,
              hostName: peer.name || remote.hostName,
            };
          }
        } catch {
          // Offline peer degrades gracefully to local graph
        }
      }),
    );

    return {
      nodeId: local.nodeId,
      hostName: local.hostName,
      peers: peerSummaries,
      handoffs: mergedHandoffs,
      threads: mergedThreads,
      delegations: mergedDelegations,
      chains: buildHandoffChains(mergedHandoffs, mergedThreads),
    };
  }

  async function resolveLocalSkillMdPath(item) {
    const candidates = [];
    if (item?.sourcePath) {
      candidates.push(
        path.basename(item.sourcePath).toLowerCase() === "skill.md"
          ? item.sourcePath
          : path.join(item.sourcePath, "SKILL.md"),
      );
    }
    const skillName = item?.name || "";
    if (skillName) {
      candidates.push(
        path.join(config.home, ".agents", "skills", skillName, "SKILL.md"),
        path.join(config.geminiConfigDir, "skills", skillName, "SKILL.md"),
        path.join(config.home, ".codex", "skills", skillName, "SKILL.md"),
        path.join(hub.hubDir, "store", "skills", skillName, "SKILL.md"),
      );
    }
    for (const candidate of candidates) {
      try {
        await access(candidate);
        return candidate;
      } catch {
        // try next
      }
    }
    return path.join(config.home, ".agents", "skills", skillName, "SKILL.md");
  }

  const enrichItems = async (registry, overrides) =>
    Promise.all(
      Object.values(registry.items ?? {}).map(async (item) => {
        if (item.type !== "skill") return item;
        const skillMdPath = await resolveLocalSkillMdPath(item);
        const parsed = await readParsedSkillFile(skillMdPath);
        return buildEnrichedSkill(item, overrides, parsed, skillMdPath);
      }),
    );

  ctx.effect(() => {
    hub.watch(() => scheduleSync(2_500));
    scheduleSync(1_500);
    syncTimer = setInterval(() => {
      hub.syncWithPeers().catch(() => {});
    }, 45_000);
    syncTimer.unref();

    const disposeRoute = ctx.webServer.register({
      kind: "prefix",
      path: "/hub/api",
      handler: async (req, res) => {
        const url = new URL(req.url ?? "/", "http://127.0.0.1");
        const pathname = url.pathname;

        try {
          if (req.method === "GET" && pathname === "/hub/api/health") {
            const id = await hub.getLocalIdentity();
            return sendJson(res, 200, { ok: true, plugin: name, version: "1.4.1", ...id });
          }

          if (req.method === "GET" && pathname === "/hub/api/handoffs") {
            const localOnly = url.searchParams.get("localOnly") === "1";
            const graph = await buildUnifiedHandoffGraph(!localOnly);
            return sendJson(res, 200, graph);
          }

          if (req.method === "GET" && pathname === "/hub/api/capabilities") {
            const [registry, overrides] = await Promise.all([
              hub.loadRegistry(),
              loadSkillOverrides(config.home, hub.hubDir),
            ]);
            return sendJson(res, 200, {
              ok: true,
              deviceId: registry.deviceId,
              deviceName: registry.deviceName,
              platform: registry.platform,
              detectedAgents: registry.detectedAgents,
              lastScanAt: registry.lastScanAt,
              lastPeerSyncAt: registry.lastPeerSyncAt,
              skillCategories: SKILL_CATEGORIES,
              peers: Object.values(registry.peers ?? {}),
              items: await enrichItems(registry, overrides),
              conflicts: registry.conflicts ?? [],
            });
          }

          if (req.method === "GET" && pathname === "/hub/api/skills/raw") {
            const skillName = String(url.searchParams.get("name") || "").trim();
            if (!skillName || /[\\/]/u.test(skillName) || skillName.includes("..")) {
              return sendJson(res, 400, { ok: false, error: "Valid skill name is required" });
            }
            const registry = await hub.loadRegistry();
            const item = registry.items?.[`skill:${skillName}`] || { name: skillName };
            const skillMdPath = await resolveLocalSkillMdPath(item);
            try {
              const content = await readFile(skillMdPath, "utf8");
              return sendJson(res, 200, { ok: true, name: skillName, path: skillMdPath, content });
            } catch {
              // Fallback: read from paired peer if local bundle didn't include SKILL.md yet
              if (url.searchParams.get("localOnly") !== "1") {
                const peers = await hub.loadPeers();
                for (const peer of peers) {
                  const base = await resolvePeerHttpOrigin(peer);
                  if (!base) continue;
                  try {
                    const pResp = await fetch(
                      `${base}/hub/api/skills/raw?name=${encodeURIComponent(skillName)}&localOnly=1`,
                      {
                        headers: { authorization: `Bearer ${peer.token}` },
                        signal: AbortSignal.timeout(4_000),
                      },
                    );
                    if (pResp.ok) {
                      const pJson = await pResp.json();
                      if (pJson?.ok && typeof pJson.content === "string") {
                        return sendJson(res, 200, {
                          ok: true,
                          name: skillName,
                          path: pJson.path || skillMdPath,
                          remoteHost: peer.name,
                          content: pJson.content,
                        });
                      }
                    }
                  } catch {
                    // try next peer
                  }
                }
              }
              return sendJson(res, 404, { ok: false, error: "SKILL.md not found on this host", path: skillMdPath });
            }
          }

          if (req.method === "POST" && pathname === "/hub/api/skills/override") {
            const body = await readJsonBody(req);
            if (!body.name) return sendJson(res, 400, { ok: false, error: "name is required" });
            const overrides = await saveSkillOverride(config.home, hub.hubDir, {
              name: String(body.name),
              category: body.category,
              resetCategory: Boolean(body.resetCategory),
              note: body.note,
              resetNote: Boolean(body.resetNote),
            });
            scheduleSync(1_000);
            const registry = await hub.loadRegistry();
            return sendJson(res, 200, {
              ok: true,
              overrides,
              skillCategories: SKILL_CATEGORIES,
              items: await enrichItems(registry, overrides),
            });
          }

          if (req.method === "POST" && pathname === "/hub/api/capabilities/sync") {
            const result = await hub.syncAll();
            const [registry, overrides] = await Promise.all([
              hub.loadRegistry(),
              loadSkillOverrides(config.home, hub.hubDir),
            ]);
            return sendJson(res, 200, {
              ok: true,
              result,
              skillCategories: SKILL_CATEGORIES,
              items: await enrichItems(registry, overrides),
              peers: Object.values(registry.peers ?? {}),
              conflicts: registry.conflicts ?? [],
              lastScanAt: registry.lastScanAt,
              lastPeerSyncAt: registry.lastPeerSyncAt,
            });
          }

          if (req.method === "POST" && pathname === "/hub/api/capabilities/install") {
            const body = await readJsonBody(req);
            const registry = await hub.installCapability(body);
            const overrides = await loadSkillOverrides(config.home, hub.hubDir);
            scheduleSync(500);
            return sendJson(res, 200, {
              ok: true,
              skillCategories: SKILL_CATEGORIES,
              items: await enrichItems(registry, overrides),
            });
          }

          if (req.method === "POST" && pathname === "/hub/api/capabilities/update") {
            const body = await readJsonBody(req);
            if (!body.id) return sendJson(res, 400, { ok: false, error: "id is required" });
            const item = await hub.updateCapability(body.id, body.patch ?? body);
            const overrides = await loadSkillOverrides(config.home, hub.hubDir);
            let enriched = item;
            if (item?.type === "skill") {
              const skillMdPath = await resolveLocalSkillMdPath(item);
              const parsed = await readParsedSkillFile(skillMdPath);
              enriched = buildEnrichedSkill(item, overrides, parsed, skillMdPath);
            }
            return sendJson(res, 200, { ok: true, item: enriched });
          }

          if (req.method === "POST" && pathname === "/hub/api/capabilities/uninstall") {
            const body = await readJsonBody(req);
            if (!body.id) return sendJson(res, 400, { ok: false, error: "id is required" });
            const result = await hub.uninstallCapability(body.id);
            return sendJson(res, 200, { ok: true, ...result });
          }

          if (req.method === "GET" && pathname === "/hub/api/sync/manifest") {
            const manifest = await hub.exportManifest();
            return sendJson(res, 200, manifest);
          }

          if (req.method === "GET" && pathname.startsWith("/hub/api/sync/bundle/")) {
            const id = decodeURIComponent(pathname.slice("/hub/api/sync/bundle/".length));
            const bundle = await hub.exportBundle(id);
            if (!bundle) return sendJson(res, 404, { ok: false, error: "Capability not found" });
            return sendJson(res, 200, bundle);
          }

          if (req.method === "POST" && pathname === "/hub/api/mcp/rpc") {
            const body = await readJsonBody(req);
            if (!body.serverName || !body.request) {
              return sendJson(res, 400, { ok: false, error: "serverName and request are required" });
            }
            const rpcRes = await mcpExecutor.handleJsonRpc(body.serverName, body.request);
            return sendJson(res, 200, rpcRes);
          }

          return sendJson(res, 404, { ok: false, error: `Unknown hub endpoint: ${pathname}` });
        } catch (err) {
          return sendJson(res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      },
    });

    return () => {
      disposeRoute();
      hub.stopWatch();
      mcpExecutor.closeAll();
      if (syncTimer) clearInterval(syncTimer);
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, "codexhost-unified-hub: routes & sync");
}
