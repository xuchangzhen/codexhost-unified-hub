import { readdir, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

async function optionalReadJson(p, fallback = null) {
  try {
    return JSON.parse(await readFile(p, "utf8"));
  } catch {
    return fallback;
  }
}

/**
 * Read local CodexHost Handoff metadata (`mapping-store/handoffs/handoffs.json`),
 * Delegation links (`mapping-store/delegations/*.json`), and external thread metadata
 * (`mapping-store/threads/*.json`), strictly read-only.
 */
export async function readLocalSessionGraph(codexHostDataDir) {
  const mappingDir = path.join(codexHostDataDir, "mapping-store");
  const nodeFile = path.join(codexHostDataDir, "web", "node-identity-v1.json");
  const nodeIdentity = await optionalReadJson(nodeFile, {});
  const hostName = os.hostname();
  const nodeId = nodeIdentity?.nodeId || hostName;

  // 1. Handoffs map: targetThreadId -> ThreadHandoffMetadata
  const handoffsRaw = await optionalReadJson(path.join(mappingDir, "handoffs", "handoffs.json"), {});
  const handoffs = {};
  if (handoffsRaw && typeof handoffsRaw === "object") {
    const entries = Array.isArray(handoffsRaw.handoffs)
      ? handoffsRaw.handoffs
      : Object.entries(handoffsRaw.handoffs ?? handoffsRaw).map(([targetId, meta]) =>
          meta && typeof meta === "object" ? { targetThreadId: targetId, ...meta } : null,
        );
    for (const item of entries) {
      if (!item || typeof item !== "object") continue;
      const targetId = item.targetThreadId || item.threadId;
      const sourceId = item.sourceThreadId;
      if (typeof targetId !== "string" || typeof sourceId !== "string") continue;
      handoffs[targetId] = {
        targetThreadId: targetId,
        sourceThreadId: sourceId,
        sourceHarnessId: item.sourceHarnessId || "unknown",
        sourceModel: item.sourceModel || null,
        targetHarnessId: item.targetHarnessId || "unknown",
        targetModel: item.targetModel || null,
        totalTurns: item.totalTurns ?? null,
        boundaryTurnNumber: item.boundaryTurnNumber ?? null,
        omittedTurns: item.omittedTurns ?? 0,
        createdAtMs: item.createdAtMs ?? 0,
        hostName,
        nodeId,
      };
    }
  }

  // 2. Thread metadata (harnessId, title, cwd, projectId, forkedFrom)
  const threads = {};
  try {
    const files = await readdir(path.join(mappingDir, "threads"));
    for (const name of files) {
      if (!name.endsWith(".json")) continue;
      const rec = await optionalReadJson(path.join(mappingDir, "threads", name), null);
      if (!rec || typeof rec.hostThreadId !== "string") continue;
      threads[rec.hostThreadId] = {
        threadId: rec.hostThreadId,
        harnessId: rec.harnessId || rec.nativeSessionRef?.harnessId || "unknown",
        title: rec.title || "",
        cwd: rec.cwd || "",
        projectId: rec.projectId || null,
        forkedFromThreadId: rec.forkedFromThreadId || rec.sourceThreadId || null,
        archived: rec.archived === true,
        updatedAt: rec.updatedAt || null,
        turnCount: Array.isArray(rec.turnMappings) ? rec.turnMappings.length : 0,
        hostName,
        nodeId,
      };
    }
  } catch {
    // ignore
  }

  // 3. Delegation parent links
  const delegations = {};
  try {
    const files = await readdir(path.join(mappingDir, "delegations"));
    for (const name of files) {
      if (!name.endsWith(".json")) continue;
      const rec = await optionalReadJson(path.join(mappingDir, "delegations", name), null);
      if (!rec || typeof rec.childThreadId !== "string") continue;
      delegations[rec.childThreadId] = {
        childThreadId: rec.childThreadId,
        parentThreadId: rec.parentThreadId || null,
        targetHarnessId: rec.targetHarnessId || null,
        hostName,
        nodeId,
      };
    }
  } catch {
    // ignore
  }

  return {
    nodeId,
    hostName,
    handoffs,
    threads,
    delegations,
    chains: buildHandoffChains(handoffs, threads),
  };
}

/**
 * Given targetThreadId -> handoff edge map, compute multi-hop logical Handoff chains:
 *   Chain = [rootThread, hop1, hop2, ..., headThread]
 * Also computes:
 *   - `supersededIds`: all non-head predecessor thread IDs that can be collapsed in the sidebar
 *   - `chainByThreadId`: lookup from ANY thread ID (head or predecessor) to its full chain metadata
 *   - `participantsByThreadId`: unique set of all Harness IDs that participated in that chain
 */
export function buildHandoffChains(handoffs, threads = {}) {
  const byTarget = new Map(Object.entries(handoffs || {}));
  const childrenBySource = new Map();

  for (const [targetId, edge] of byTarget.entries()) {
    const src = edge.sourceThreadId;
    if (!src || src === targetId) continue;
    let list = childrenBySource.get(src);
    if (!list) {
      list = [];
      childrenBySource.set(src, list);
    }
    list.push({ targetId, edge });
  }

  // Sort multi-branch handoffs from same source by newest first
  for (const list of childrenBySource.values()) {
    list.sort((a, b) => (b.edge.createdAtMs ?? 0) - (a.edge.createdAtMs ?? 0));
  }

  const chains = [];
  const supersededIds = new Set();
  const chainByThreadId = {};
  const participantsByThreadId = {};

  // Every leaf/head node (a target that has no outgoing handoff edge) defines a logical chain
  const heads = [];
  for (const targetId of byTarget.keys()) {
    if (!childrenBySource.has(targetId)) {
      heads.push(targetId);
    }
  }

  for (const headId of heads) {
    const steps = [];
    const visited = new Set();
    let curId = headId;

    while (curId && !visited.has(curId)) {
      visited.add(curId);
      const edge = byTarget.get(curId);
      const tMeta = threads[curId] || {};

      if (edge) {
        steps.unshift({
          threadId: curId,
          harnessId: edge.targetHarnessId || tMeta.harnessId || "unknown",
          model: edge.targetModel || null,
          title: tMeta.title || "",
          hostName: edge.hostName || tMeta.hostName || "",
          nodeId: edge.nodeId || tMeta.nodeId || "",
          turnCount: tMeta.turnCount ?? null,
          boundaryTurnNumber: edge.boundaryTurnNumber ?? null,
          createdAtMs: edge.createdAtMs ?? 0,
          isHead: curId === headId,
        });
        const prevId = edge.sourceThreadId;
        if (!byTarget.has(prevId) && !visited.has(prevId)) {
          visited.add(prevId);
          const rootMeta = threads[prevId] || {};
          steps.unshift({
            threadId: prevId,
            harnessId: edge.sourceHarnessId || rootMeta.harnessId || "unknown",
            model: edge.sourceModel || null,
            title: rootMeta.title || "",
            hostName: edge.hostName || rootMeta.hostName || "",
            nodeId: edge.nodeId || rootMeta.nodeId || "",
            turnCount: edge.totalTurns ?? rootMeta.turnCount ?? null,
            boundaryTurnNumber: null,
            createdAtMs: 0,
            isHead: false,
          });
          curId = null;
        } else {
          curId = prevId;
        }
      } else {
        curId = null;
      }
    }

    if (steps.length < 2) continue;

    const participants = [...new Set(steps.map((s) => s.harnessId).filter((h) => h && h !== "unknown"))];
    const chain = {
      chainId: `handoff:${headId}`,
      headThreadId: headId,
      rootThreadId: steps[0].threadId,
      hopCount: steps.length - 1,
      participants,
      currentHarnessId: steps[steps.length - 1].harnessId,
      steps,
    };
    chains.push(chain);

    for (const s of steps) {
      if (s.threadId !== headId) {
        supersededIds.add(s.threadId);
      }
      chainByThreadId[s.threadId] = chain;
      participantsByThreadId[s.threadId] = participants;
    }
  }

  return {
    list: chains,
    supersededIds: [...supersededIds],
    chainByThreadId,
    participantsByThreadId,
  };
}
