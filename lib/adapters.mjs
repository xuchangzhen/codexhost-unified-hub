import { createHash, randomBytes } from "node:crypto";
import {
  copyFile,
  mkdir,
  readdir,
  readFile,
  realpath,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { safeRename } from "./fs-safe.mjs";
import { isSensitiveKey, parseCodexConfigToml, upsertCodexMcpServerToml } from "./toml-lite.mjs";

const SYSTEM_SKILL_NAMES = new Set(["codexhost-delegation", ".system"]);
const DEVICE_HINT_RE =
  /(\/Applications\/|\.app\/Contents\/|Apple Silicon|macOS|MacBook|Mac mini|Quick Look|Finder|[A-Za-z]:\\|WindowsPowerShell|%APPDATA%|%USERPROFILE%)/iu;

async function optionalStat(p) {
  try {
    return await stat(p);
  } catch {
    return null;
  }
}

async function optionalReadText(p) {
  try {
    return await readFile(p, "utf8");
  } catch {
    return null;
  }
}

export function sha256Text(text) {
  return createHash("sha256").update(String(text ?? ""), "utf8").digest("hex").slice(0, 16);
}

/**
 * Recursively collect all regular files in a skill directory (relative POSIX paths -> Buffer)
 * and compute a deterministic SHA-256 content hash.
 */
export async function readDirectoryBundle(rootDir, maxBytes = 10 * 1024 * 1024) {
  const files = [];
  let totalBytes = 0;

  async function walk(dir, relPrefix) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    // Prioritize SKILL.md and top-level files before descending into heavy asset subdirectories
    entries.sort((a, b) => {
      const aSkill = a.name.toLowerCase() === "skill.md" ? 0 : a.isDirectory() ? 2 : 1;
      const bSkill = b.name.toLowerCase() === "skill.md" ? 0 : b.isDirectory() ? 2 : 1;
      return aSkill - bSkill || a.name.localeCompare(b.name);
    });
    for (const entry of entries) {
      if (
        entry.name === ".DS_Store" ||
        entry.name === ".git" ||
        entry.name === "node_modules" ||
        entry.name === ".codexhost-hub-managed.json"
      ) {
        continue;
      }
      const full = path.join(dir, entry.name);
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await walk(full, rel);
      } else if (entry.isFile() || entry.isSymbolicLink()) {
        const st = await optionalStat(full);
        if (!st?.isFile()) continue;
        if (totalBytes + st.size > maxBytes) continue;
        const buf = await readFile(full);
        totalBytes += buf.length;
        files.push({ relPath: rel, contentBase64: buf.toString("base64"), size: buf.length });
      }
    }
  }

  await walk(rootDir, "");
  const hash = createHash("sha256");
  for (const f of files) {
    hash.update(f.relPath + "\0");
    hash.update(Buffer.from(f.contentBase64, "base64"));
    hash.update("\0");
  }
  return {
    files,
    totalBytes,
    contentHash: hash.digest("hex").slice(0, 16),
  };
}

export async function writeDirectoryBundle(targetDir, files) {
  await mkdir(targetDir, { recursive: true });
  const keepRel = new Set();
  for (const f of files) {
    const cleanRel = String(f.relPath || "").replaceAll("\\", "/");
    if (!cleanRel || cleanRel.startsWith("/") || cleanRel.includes("..")) continue;
    keepRel.add(cleanRel);
    const full = path.join(targetDir, cleanRel);
    await mkdir(path.dirname(full), { recursive: true });
    const tmp = `${full}.${randomBytes(4).toString("hex")}.tmp`;
    await writeFile(tmp, Buffer.from(f.contentBase64, "base64"));
    await safeRename(tmp, full);
  }
  // Remove stale files no longer in the bundle
  async function prune(dir, relPrefix) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await prune(full, rel);
      } else if (
        entry.isFile() &&
        !keepRel.has(rel) &&
        !entry.name.endsWith(".tmp") &&
        entry.name !== ".codexhost-hub-managed.json"
      ) {
        await rm(full, { force: true }).catch(() => {});
      }
    }
  }
  await prune(targetDir, "");
}

export function parseSkillFrontmatter(markdown) {
  const text = String(markdown ?? "");
  const m = /^---\r?\n([\s\S]*?)\r?\n---/u.exec(text);
  const meta = { name: "", description: "", version: "" };
  if (!m) return meta;
  const lines = m[1].split(/\r?\n/u);
  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i];
    if (/^\s/u.test(rawLine)) continue;
    const kv = /^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/u.exec(rawLine.trim());
    if (!kv) continue;
    const key = kv[1].toLowerCase();
    let val = kv[2].trim();
    if (/^[>|][+-]?$/u.test(val)) {
      const blockLines = [];
      while (i + 1 < lines.length && (/^\s+/u.test(lines[i + 1]) || lines[i + 1].trim() === "")) {
        i += 1;
        const trimmed = lines[i].trim();
        if (trimmed) blockLines.push(trimmed);
      }
      val = blockLines.join(" ").trim();
    } else {
      val = val.replace(/^["']|["']$/gu, "");
    }
    if (key === "name") meta.name = val;
    else if (key === "description") meta.description = val;
    else if (key === "version") meta.version = val;
  }
  return meta;
}

export function classifyMcpPortability(spec) {
  if (!spec || typeof spec !== "object") return { portable: false, scope: "device" };
  if (typeof spec.url === "string" && /^https?:\/\//iu.test(spec.url)) {
    const isLocal = /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])/iu.test(spec.url);
    return {
      portable: !isLocal,
      scope: isLocal ? "device" : "global",
      bridgeableRemoteMcp: isLocal,
    };
  }
  const cmd = String(spec.command ?? "");
  const argsStr = Array.isArray(spec.args) ? spec.args.join(" ") : "";
  const combined = `${cmd} ${argsStr}`;
  if (
    combined.includes("/Applications/") ||
    combined.includes(".app/") ||
    combined.includes("/Users/") ||
    combined.includes("/home/") ||
    /[A-Za-z]:[\\/]/u.test(combined) ||
    combined.includes("\\\\") ||
    combined.includes("${PLUGIN_ROOT}") ||
    cmd.startsWith("./") ||
    cmd.startsWith(".\\") ||
    cmd.startsWith("/")
  ) {
    return {
      portable: false,
      scope: "device",
      bridgeableRemoteMcp: true,
    };
  }
  const baseCmd = path.win32.basename(cmd).replace(/\.(?:exe|cmd|bat)$/iu, "").toLowerCase();
  if (["npx", "uvx", "node", "python3", "python", "docker", "bunx"].includes(baseCmd)) {
    return {
      portable: true,
      scope: "global",
      bridgeableRemoteMcp: false,
    };
  }
  return {
    portable: false,
    scope: "device",
    bridgeableRemoteMcp: true,
  };
}

function sanitizeMcpEnv(envObj) {
  const envKeys = [];
  const safeEnv = {};
  if (!envObj || typeof envObj !== "object") return { envKeys, safeEnv };
  for (const [k, v] of Object.entries(envObj)) {
    envKeys.push(k);
    if (!isSensitiveKey(k) && typeof v === "string") {
      safeEnv[k] = v;
    }
  }
  return { envKeys, safeEnv };
}

/**
 * Scan a directory containing `<skillName>/SKILL.md` folders.
 */
async function scanSkillsDir(dirPath, meta) {
  const results = [];
  let entries;
  try {
    entries = await readdir(dirPath, { withFileTypes: true });
  } catch {
    return results;
  }

  for (const entry of entries) {
    if (SYSTEM_SKILL_NAMES.has(entry.name) || entry.name.startsWith(".")) continue;
    const skillDir = path.join(dirPath, entry.name);
    const st = await optionalStat(skillDir);
    if (!st?.isDirectory()) continue;

    const skillMdPath = path.join(skillDir, "SKILL.md");
    const mdText = await optionalReadText(skillMdPath);
    if (mdText === null) continue;

    const fm = parseSkillFrontmatter(mdText);
    const skillName = fm.name || entry.name;
    let resolvedDir = skillDir;
    try {
      resolvedDir = await realpath(skillDir);
    } catch {
      // keep logical path
    }
    const bundle = await readDirectoryBundle(resolvedDir);
    const mdStat = await optionalStat(skillMdPath);

    results.push({
      id: `skill:${skillName}`,
      type: "skill",
      name: skillName,
      description: fm.description || `${skillName} skill`,
      version: fm.version || "1.0.0",
      contentHash: bundle.contentHash,
      updatedAt: mdStat ? new Date(mdStat.mtimeMs).toISOString() : new Date().toISOString(),
      sourceAgent: meta.sourceAgent,
      sourcePath: skillDir,
      resolvedPath: resolvedDir,
      extractedFromPlugin: meta.extractedFromPlugin ?? null,
      scope: meta.scope ?? "global",
      projectPath: meta.projectPath ?? null,
      enabled: meta.enabled !== false,
      portable: true,
      targetAgents: ["*"],
      bundle,
    });
  }
  return results;
}

/**
 * Discover all local capabilities across Antigravity, Codex, DSH, Claude Code,
 * CodexHost Roles, and known project workspaces.
 */
export async function discoverLocalCapabilities({
  home = os.homedir(),
  codexHostDataDir,
  geminiConfigDir,
  projectPaths = [],
  deviceId,
  deviceName,
}) {
  const discovered = [];
  const detectedAgents = [];

  const dirs = {
    antigravity: geminiConfigDir || path.join(home, ".gemini", "config"),
    codex: path.join(home, ".codex"),
    dsh: path.join(home, ".dsh"),
    claude: path.join(home, ".claude"),
    shared: path.join(home, ".agents"),
    roles: path.join(codexHostDataDir || path.join(home, ".codexhost"), "roles"),
  };

  for (const [agent, dir] of Object.entries(dirs)) {
    if (agent === "roles" || agent === "shared") continue;
    if ((await optionalStat(dir))?.isDirectory()) {
      detectedAgents.push(agent);
    }
  }

  // 1. Skills across all Agent directories
  const skillScanTargets = [
    { dir: path.join(dirs.antigravity, "skills"), sourceAgent: "antigravity", enabled: true },
    { dir: path.join(dirs.codex, "skills"), sourceAgent: "codex", enabled: true },
    { dir: path.join(dirs.dsh, "skills"), sourceAgent: "deepseek-harness", enabled: true },
    { dir: path.join(dirs.dsh, "skills-off"), sourceAgent: "deepseek-harness", enabled: false },
    { dir: path.join(dirs.claude, "skills"), sourceAgent: "claude-code", enabled: true },
    { dir: path.join(dirs.shared, "skills"), sourceAgent: "shared", enabled: true },
  ];

  for (const target of skillScanTargets) {
    const items = await scanSkillsDir(target.dir, target);
    discovered.push(...items);
  }

  // 2. Antigravity Plugins + Extract compatible Skills, MCPs & Rules from Plugins!
  const agyPluginsDir = path.join(dirs.antigravity, "plugins");
  let agyPluginConfig = {};
  try {
    const cfg = JSON.parse(await readFile(path.join(dirs.antigravity, "config.json"), "utf8"));
    agyPluginConfig = cfg?.plugins ?? {};
  } catch {
    // ignore
  }

  try {
    const pluginEntries = await readdir(agyPluginsDir, { withFileTypes: true });
    for (const pEntry of pluginEntries) {
      if (!pEntry.isDirectory() || pEntry.name.startsWith(".")) continue;
      const pDir = path.join(agyPluginsDir, pEntry.name);
      const pEnabled = agyPluginConfig[pEntry.name]?.enabled !== false;

      // Read plugin manifest if present
      let pManifest = {};
      for (const candidate of ["plugin.json", "manifest.json", "package.json"]) {
        const raw = await optionalReadText(path.join(pDir, candidate));
        if (raw) {
          try {
            pManifest = JSON.parse(raw);
            break;
          } catch {
            // ignore
          }
        }
      }

      // Extract portable skills bundled inside this plugin (e.g. dsh-skills!)
      const extractedSkills = await scanSkillsDir(path.join(pDir, "skills"), {
        sourceAgent: "antigravity",
        extractedFromPlugin: pEntry.name,
        scope: "global",
        enabled: pEnabled,
      });
      discovered.push(...extractedSkills);

      // Extract plugin rules (e.g. file-cards/rules/AGENTS.md)
      const pluginRuleText = await optionalReadText(path.join(pDir, "rules", "AGENTS.md"));
      const extractedCapabilities = extractedSkills.map((s) => s.id);
      if (pluginRuleText && pluginRuleText.trim()) {
        const ruleId = `rule:plugin-${pEntry.name}`;
        extractedCapabilities.push(ruleId);
        discovered.push({
          id: ruleId,
          type: "rule",
          name: `${pEntry.name} (Plugin Rule)`,
          description: `Extracted from Antigravity plugin ${pEntry.name}`,
          version: pManifest.version || "1.0.0",
          contentHash: sha256Text(pluginRuleText),
          updatedAt: new Date().toISOString(),
          sourceAgent: "antigravity",
          sourcePath: path.join(pDir, "rules", "AGENTS.md"),
          extractedFromPlugin: pEntry.name,
          scope: "agent",
          enabled: pEnabled,
          portable: false,
          targetAgents: ["antigravity"],
          content: pluginRuleText,
        });
      }

      // Extract plugin MCP servers (e.g. file-cards/server.mjs)
      const serverMjs = path.join(pDir, "server.mjs");
      if ((await optionalStat(serverMjs))?.isFile()) {
        const mcpId = `mcp:${pEntry.name}_cards`;
        extractedCapabilities.push(mcpId);
        const pluginDataDir = path.join(home, ".gemini", "antigravity-cli", "plugin_data", pEntry.name);
        const mcpSpec = {
          command: process.execPath,
          args: [serverMjs, `--data_dir=${pluginDataDir}`],
          enabled: pEnabled,
        };
        discovered.push({
          id: mcpId,
          type: "mcp",
          name: `${pEntry.name}_cards`,
          description: `Plugin MCP from ${pEntry.name} (bridgeable cross-device)`,
          version: pManifest.version || "1.0.0",
          contentHash: sha256Text(JSON.stringify(mcpSpec)),
          updatedAt: new Date().toISOString(),
          sourceAgent: "antigravity",
          sourcePath: serverMjs,
          extractedFromPlugin: pEntry.name,
          scope: "device",
          enabled: pEnabled,
          portable: false,
          bridgeableRemoteMcp: true,
          targetAgents: ["antigravity"],
          mcpConfig: mcpSpec,
        });
      }

      discovered.push({
        id: `plugin:antigravity:${pEntry.name}`,
        type: "plugin",
        name: pEntry.name,
        description: pManifest.description || `Antigravity plugin (${extractedCapabilities.length} extracted items)`,
        version: pManifest.version || "1.0.0",
        contentHash: sha256Text(`${pEntry.name}:${pManifest.version || ""}:${pEnabled}`),
        updatedAt: new Date().toISOString(),
        sourceAgent: "antigravity",
        sourcePath: pDir,
        scope: "agent",
        enabled: pEnabled,
        portable: false,
        targetAgents: ["antigravity"],
        extractedCapabilities,
      });
    }
  } catch {
    // No antigravity plugins dir
  }

  // 3. Antigravity Global MCP (`~/.gemini/config/mcp_config.json`)
  const agyMcpRaw = await optionalReadText(path.join(dirs.antigravity, "mcp_config.json"));
  if (agyMcpRaw && agyMcpRaw.trim()) {
    try {
      const parsed = JSON.parse(agyMcpRaw);
      const servers = parsed?.mcpServers ?? {};
      for (const [name, cfg] of Object.entries(servers)) {
        if (!cfg || typeof cfg !== "object") continue;
        // Skip our own generated remote bridge proxies during discovery
        if (Array.isArray(cfg.args) && cfg.args.some((a) => String(a).includes("remote-mcp-bridge.mjs"))) {
          continue;
        }
        const { envKeys, safeEnv } = sanitizeMcpEnv(cfg.env);
        const mcpConfig = {
          ...(cfg.url || cfg.serverUrl ? { url: cfg.url || cfg.serverUrl } : {}),
          ...(cfg.command ? { command: cfg.command } : {}),
          ...(Array.isArray(cfg.args) ? { args: cfg.args.map(String) } : {}),
          enabled: cfg.disabled !== true && cfg.enabled !== false,
          envKeys,
          safeEnv,
        };
        const cls = classifyMcpPortability(mcpConfig);
        discovered.push({
          id: `mcp:${name}`,
          type: "mcp",
          name,
          description: mcpConfig.url ? `Remote MCP (${mcpConfig.url})` : `Stdio MCP (${mcpConfig.command || ""})`,
          version: "1.0.0",
          contentHash: sha256Text(JSON.stringify(mcpConfig)),
          updatedAt: new Date().toISOString(),
          sourceAgent: "antigravity",
          sourcePath: path.join(dirs.antigravity, "mcp_config.json"),
          scope: cls.scope,
          enabled: mcpConfig.enabled,
          portable: cls.portable,
          bridgeableRemoteMcp: cls.bridgeableRemoteMcp,
          targetAgents: cls.portable ? ["*"] : ["antigravity"],
          mcpConfig,
        });
      }
    } catch {
      // ignore invalid JSON
    }
  }

  // 4. Codex Config (`~/.codex/config.toml` -> MCP Servers + Plugins)
  const codexTomlRaw = await optionalReadText(path.join(dirs.codex, "config.toml"));
  if (codexTomlRaw) {
    const parsed = parseCodexConfigToml(codexTomlRaw);
    for (const [name, cfg] of Object.entries(parsed.mcpServers)) {
      if (Array.isArray(cfg.args) && cfg.args.some((a) => String(a).includes("remote-mcp-bridge.mjs"))) {
        continue;
      }
      const cls = classifyMcpPortability(cfg);
      discovered.push({
        id: `mcp:${name}`,
        type: "mcp",
        name,
        description: cfg.url ? `Remote MCP (${cfg.url})` : `Stdio MCP (${cfg.command || ""})`,
        version: "1.0.0",
        contentHash: sha256Text(JSON.stringify(cfg)),
        updatedAt: new Date().toISOString(),
        sourceAgent: "codex",
        sourcePath: path.join(dirs.codex, "config.toml"),
        scope: cls.scope,
        enabled: cfg.enabled !== false,
        portable: cls.portable,
        bridgeableRemoteMcp: cls.bridgeableRemoteMcp,
        targetAgents: cls.portable ? ["*"] : ["codex"],
        mcpConfig: cfg,
      });
    }
    for (const [name, p] of Object.entries(parsed.plugins)) {
      discovered.push({
        id: `plugin:codex:${name}`,
        type: "plugin",
        name,
        description: `Codex plugin (${name})`,
        version: "1.0.0",
        contentHash: sha256Text(`${name}:${p.enabled}`),
        updatedAt: new Date().toISOString(),
        sourceAgent: "codex",
        sourcePath: path.join(dirs.codex, "config.toml"),
        scope: "agent",
        enabled: p.enabled !== false,
        portable: false,
        targetAgents: ["codex"],
      });
    }
  }

  // 5. DSH Plugins (`~/.dsh/plugins` & `local-plugins`)
  for (const sub of ["plugins", "local-plugins"]) {
    try {
      const entries = await readdir(path.join(dirs.dsh, sub), { withFileTypes: true });
      for (const e of entries) {
        if (!e.isDirectory() || e.name.startsWith(".")) continue;
        discovered.push({
          id: `plugin:dsh:${e.name}`,
          type: "plugin",
          name: e.name,
          description: `DSH plugin (${sub})`,
          version: "1.0.0",
          contentHash: sha256Text(`dsh:${sub}:${e.name}`),
          updatedAt: new Date().toISOString(),
          sourceAgent: "deepseek-harness",
          sourcePath: path.join(dirs.dsh, sub, e.name),
          scope: "agent",
          enabled: true,
          portable: false,
          targetAgents: ["deepseek-harness"],
        });
      }
    } catch {
      // ignore
    }
  }

  // 6. Rules (`~/.gemini/config/AGENTS.md`, `~/.codex/AGENTS.md`, `~/.codex/rules/*.rules`, `~/.claude/CLAUDE.md`)
  const ruleFiles = [
    { id: "rule:antigravity-agents-md", name: "Antigravity AGENTS.md", file: path.join(dirs.antigravity, "AGENTS.md"), sourceAgent: "antigravity" },
    { id: "rule:codex-agents-md", name: "Codex AGENTS.md", file: path.join(dirs.codex, "AGENTS.md"), sourceAgent: "codex" },
    { id: "rule:claude-md", name: "Claude CLAUDE.md", file: path.join(dirs.claude, "CLAUDE.md"), sourceAgent: "claude-code" },
  ];
  for (const rf of ruleFiles) {
    const content = await optionalReadText(rf.file);
    if (!content || !content.trim()) continue;
    const isDeviceSpecific = DEVICE_HINT_RE.test(content);
    const st = await optionalStat(rf.file);
    discovered.push({
      id: rf.id,
      type: "rule",
      name: rf.name,
      description: content.trim().split(/\r?\n/u)[0].replace(/^#+\s*/u, "").slice(0, 100),
      version: "1.0.0",
      contentHash: sha256Text(content),
      updatedAt: st ? new Date(st.mtimeMs).toISOString() : new Date().toISOString(),
      sourceAgent: rf.sourceAgent,
      sourcePath: rf.file,
      scope: isDeviceSpecific ? "device" : "global",
      enabled: true,
      portable: !isDeviceSpecific,
      targetAgents: isDeviceSpecific ? [rf.sourceAgent] : ["*"],
      content,
    });
  }

  // Codex `.rules` files
  try {
    const codexRulesDir = path.join(dirs.codex, "rules");
    const rFiles = await readdir(codexRulesDir);
    for (const name of rFiles) {
      if (!name.endsWith(".rules")) continue;
      const full = path.join(codexRulesDir, name);
      const content = await optionalReadText(full);
      if (!content || !content.trim()) continue;
      discovered.push({
        id: `rule:codex-${name}`,
        type: "rule",
        name: `Codex ${name}`,
        description: `Codex permission rules (${name})`,
        version: "1.0.0",
        contentHash: sha256Text(content),
        updatedAt: new Date().toISOString(),
        sourceAgent: "codex",
        sourcePath: full,
        scope: "agent",
        enabled: true,
        portable: false,
        targetAgents: ["codex"],
        content,
      });
    }
  } catch {
    // ignore
  }

  // 7. Hooks (`~/.gemini/config/hooks.json`, `~/.codex/hooks.json`)
  const hookFiles = [
    { file: path.join(dirs.antigravity, "hooks.json"), sourceAgent: "antigravity" },
    { file: path.join(dirs.codex, "hooks.json"), sourceAgent: "codex" },
  ];
  for (const hf of hookFiles) {
    const raw = await optionalReadText(hf.file);
    if (!raw || !raw.trim()) continue;
    try {
      const parsed = JSON.parse(raw);
      if (hf.sourceAgent === "antigravity" && parsed && typeof parsed === "object") {
        for (const [hookName, cfg] of Object.entries(parsed)) {
          discovered.push({
            id: `hook:antigravity:${hookName}`,
            type: "hook",
            name: hookName,
            description: `Antigravity lifecycle hook (${Object.keys(cfg).filter((k) => k !== "enabled").join(", ")})`,
            version: "1.0.0",
            contentHash: sha256Text(JSON.stringify(cfg)),
            updatedAt: new Date().toISOString(),
            sourceAgent: "antigravity",
            sourcePath: hf.file,
            scope: "device",
            enabled: cfg?.enabled !== false,
            portable: false,
            targetAgents: ["antigravity"],
          });
        }
      } else if (hf.sourceAgent === "codex" && parsed?.hooks && typeof parsed.hooks === "object") {
        const events = Object.keys(parsed.hooks);
        discovered.push({
          id: "hook:codex:hooks-json",
          type: "hook",
          name: "Codex hooks.json",
          description: `Codex hooks (${events.length} events: ${events.slice(0, 4).join(", ")})`,
          version: "1.0.0",
          contentHash: sha256Text(raw),
          updatedAt: new Date().toISOString(),
          sourceAgent: "codex",
          sourcePath: hf.file,
          scope: "device",
          enabled: true,
          portable: false,
          targetAgents: ["codex"],
        });
      }
    } catch {
      // ignore
    }
  }

  // 8. CodexHost Roles (`~/.codexhost/roles/*.md`)
  try {
    const roleFiles = await readdir(dirs.roles);
    for (const file of roleFiles) {
      if (!file.endsWith(".md")) continue;
      const slug = file.slice(0, -3);
      const full = path.join(dirs.roles, file);
      const content = await optionalReadText(full);
      if (!content) continue;
      const st = await optionalStat(full);
      const fm = parseSkillFrontmatter(content);
      discovered.push({
        id: `role:${slug}`,
        type: "role",
        name: fm.name || slug,
        description: fm.description || `CodexHost Role (${slug})`,
        version: "1.0.0",
        contentHash: sha256Text(content),
        updatedAt: st ? new Date(st.mtimeMs).toISOString() : new Date().toISOString(),
        sourceAgent: "codexhost",
        sourcePath: full,
        scope: "global",
        enabled: true,
        portable: true,
        targetAgents: ["*"],
        content,
        slug,
      });
    }
  } catch {
    // ignore
  }

  // 9. Project-scoped capabilities (`.agents/skills/`, `AGENTS.md`, `.mcp.json`)
  for (const projDir of projectPaths) {
    if (!(await optionalStat(projDir))?.isDirectory()) continue;
    const projSkills = await scanSkillsDir(path.join(projDir, ".agents", "skills"), {
      sourceAgent: "project",
      scope: "project",
      projectPath: projDir,
      enabled: true,
    });
    for (const s of projSkills) {
      s.id = `skill:project:${path.basename(projDir)}:${s.name}`;
      discovered.push(s);
    }
    for (const rName of ["AGENTS.md", "GEMINI.md"]) {
      const rPath = path.join(projDir, rName);
      const text = await optionalReadText(rPath);
      if (text && text.trim()) {
        discovered.push({
          id: `rule:project:${path.basename(projDir)}:${rName}`,
          type: "rule",
          name: `${path.basename(projDir)} / ${rName}`,
          description: text.trim().split(/\r?\n/u)[0].replace(/^#+\s*/u, "").slice(0, 100),
          version: "1.0.0",
          contentHash: sha256Text(text),
          updatedAt: new Date().toISOString(),
          sourceAgent: "project",
          sourcePath: rPath,
          scope: "project",
          projectPath: projDir,
          enabled: true,
          portable: true,
          targetAgents: ["*"],
          content: text,
        });
      }
    }
  }

  // Stamp device provenance
  for (const item of discovered) {
    item.sourceDeviceId = deviceId;
    item.sourceDeviceName = deviceName;
  }

  return { discovered, detectedAgents, dirs };
}

/**
 * Distribute canonical Hub capabilities into all compatible installed Agent directories on this host.
 */
export async function applyCapabilitiesToLocalAgents({
  items,
  storeDir,
  home = os.homedir(),
  codexHostDataDir,
  geminiConfigDir,
  bridgeScriptPath,
  deviceId,
}) {
  const applied = { skills: 0, mcps: 0, roles: 0, rules: 0, remoteBridges: 0, removed: 0 };

  const agyConfigDir = geminiConfigDir || path.join(home, ".gemini", "config");
  const codexDir = path.join(home, ".codex");
  const dshDir = path.join(home, ".dsh");
  const claudeDir = path.join(home, ".claude");
  const sharedSkillsDir = path.join(home, ".agents", "skills");
  const rolesDir = path.join(codexHostDataDir || path.join(home, ".codexhost"), "roles");

  const hasCodex = Boolean((await optionalStat(codexDir))?.isDirectory());
  const hasDsh = Boolean((await optionalStat(dshDir))?.isDirectory());
  const hasClaude = Boolean((await optionalStat(claudeDir))?.isDirectory());

  const appliesToDevice = (item) => {
    if (item.scope === "global") return true;
    if (item.scope === "device") {
      if (item.sourceDeviceId === deviceId) return true;
      return Array.isArray(item.targetDevices) && item.targetDevices.includes(deviceId);
    }
    return false;
  };

  const appliesToAgent = (item, agentId) => {
    if (!Array.isArray(item.targetAgents) || item.targetAgents.length === 0) return true;
    return item.targetAgents.includes("*") || item.targetAgents.includes(agentId);
  };

  // 1. Skills distribution across all installed Agents
  const skillTargets = [
    { agent: "shared", dir: sharedSkillsDir },
    { agent: "antigravity", dir: path.join(agyConfigDir, "skills") },
    ...(hasCodex ? [{ agent: "codex", dir: path.join(codexDir, "skills") }] : []),
    ...(hasDsh ? [{ agent: "deepseek-harness", dir: path.join(dshDir, "skills") }] : []),
    ...(hasClaude ? [{ agent: "claude-code", dir: path.join(claudeDir, "skills") }] : []),
  ];

  for (const item of items) {
    if (item.type !== "skill" || !item.portable || item.scope === "project") continue;
    if (SYSTEM_SKILL_NAMES.has(item.name)) continue;

    const canonicalDir = path.join(storeDir, "skills", item.name);
    const hasCanonical = Boolean((await optionalStat(path.join(canonicalDir, "SKILL.md")))?.isFile());
    if (!hasCanonical) continue;

    const shouldEnable = item.enabled !== false && appliesToDevice(item);
    const canonicalBundle = shouldEnable ? await readDirectoryBundle(canonicalDir) : null;

    for (const target of skillTargets) {
      if (!appliesToAgent(item, target.agent)) continue;
      const dstDir = path.join(target.dir, item.name);
      const markerPath = path.join(dstDir, ".codexhost-hub-managed.json");

      if (shouldEnable) {
        // Avoid redundant disk writes if identical hash already present
        const existingMarkerRaw = await optionalReadText(markerPath);
        if (existingMarkerRaw) {
          try {
            const m = JSON.parse(existingMarkerRaw);
            if (m.contentHash === canonicalBundle.contentHash) continue;
          } catch {
            // rewrite
          }
        }
        // Don't clobber if a symlink already points directly to identical content
        const existingSkillMd = await optionalStat(path.join(dstDir, "SKILL.md"));
        if (existingSkillMd?.isFile() && !existingMarkerRaw) {
          const existingBundle = await readDirectoryBundle(dstDir);
          if (existingBundle.contentHash === canonicalBundle.contentHash) continue;
        }
        await writeDirectoryBundle(dstDir, canonicalBundle.files);
        await writeFile(
          markerPath,
          JSON.stringify({
            managedBy: "codexhost-capability-hub",
            id: item.id,
            contentHash: canonicalBundle.contentHash,
            updatedAt: new Date().toISOString(),
          }),
        );
        applied.skills += 1;
      } else {
        // Remove only Hub-managed copies when disabled
        if ((await optionalStat(markerPath))?.isFile()) {
          await rm(dstDir, { recursive: true, force: true });
          applied.removed += 1;
        }
      }
    }
  }

  // 2. Portable Global MCPs + Remote MCP Bridge entries -> Antigravity mcp_config.json (& Codex config.toml)
  const agyMcpPath = path.join(agyConfigDir, "mcp_config.json");
  let agyMcpObj = { mcpServers: {} };
  const agyMcpRaw = await optionalReadText(agyMcpPath);
  if (agyMcpRaw && agyMcpRaw.trim()) {
    try {
      const parsed = JSON.parse(agyMcpRaw);
      if (parsed && typeof parsed === "object") {
        agyMcpObj = { ...parsed, mcpServers: { ...(parsed.mcpServers ?? {}) } };
      }
    } catch {
      // start fresh
    }
  }
  let agyMcpDirty = false;

  const codexTomlPath = path.join(codexDir, "config.toml");
  let codexTomlText = hasCodex ? await optionalReadText(codexTomlPath) : null;
  let codexTomlDirty = false;

  for (const item of items) {
    if (item.type !== "mcp") continue;

    // Case A: Portable global MCP (HTTP/SSE or cross-platform CLI)
    if (item.portable && item.scope === "global" && item.mcpConfig) {
      const name = item.name;
      if (item.enabled !== false) {
        const agyEntry = item.mcpConfig.url
          ? { serverUrl: item.mcpConfig.url, _managedBy: "codexhost-capability-hub" }
          : {
              command: item.mcpConfig.command,
              args: item.mcpConfig.args ?? [],
              ...(item.mcpConfig.safeEnv && Object.keys(item.mcpConfig.safeEnv).length > 0
                ? { env: item.mcpConfig.safeEnv }
                : {}),
              _managedBy: "codexhost-capability-hub",
            };
        if (JSON.stringify(agyMcpObj.mcpServers[name]) !== JSON.stringify(agyEntry)) {
          agyMcpObj.mcpServers[name] = agyEntry;
          agyMcpDirty = true;
          applied.mcps += 1;
        }
        if (codexTomlText !== null && appliesToAgent(item, "codex")) {
          const parsedCodex = parseCodexConfigToml(codexTomlText);
          if (!parsedCodex.mcpServers[name]) {
            codexTomlText = upsertCodexMcpServerToml(codexTomlText, name, item.mcpConfig);
            codexTomlDirty = true;
            applied.mcps += 1;
          }
        }
      } else if (agyMcpObj.mcpServers[name]?._managedBy === "codexhost-capability-hub") {
        delete agyMcpObj.mcpServers[name];
        agyMcpDirty = true;
        applied.removed += 1;
      }
    }

    // Case B: Device-exclusive MCP on ANOTHER paired device with Remote MCP Bridge enabled!
    if (
      item.bridgeableRemoteMcp &&
      item.remoteBridgeEnabled === true &&
      item.sourceDeviceId &&
      item.sourceDeviceId !== deviceId &&
      item.peerIdForRemote &&
      bridgeScriptPath
    ) {
      const bridgeName = `${item.name}_remote`;
      if (item.enabled !== false) {
        const bridgeEntry = {
          command: process.execPath,
          args: [bridgeScriptPath, "--peer", item.peerIdForRemote, "--server", item.name],
          _managedBy: "codexhost-capability-hub-remote-bridge",
        };
        if (JSON.stringify(agyMcpObj.mcpServers[bridgeName]) !== JSON.stringify(bridgeEntry)) {
          agyMcpObj.mcpServers[bridgeName] = bridgeEntry;
          agyMcpDirty = true;
          applied.remoteBridges += 1;
        }
        if (codexTomlText !== null) {
          const parsedCodex = parseCodexConfigToml(codexTomlText);
          if (!parsedCodex.mcpServers[bridgeName]) {
            codexTomlText = upsertCodexMcpServerToml(codexTomlText, bridgeName, {
              command: process.execPath,
              args: [bridgeScriptPath, "--peer", item.peerIdForRemote, "--server", item.name],
            });
            codexTomlDirty = true;
            applied.remoteBridges += 1;
          }
        }
      } else if (agyMcpObj.mcpServers[bridgeName]?._managedBy === "codexhost-capability-hub-remote-bridge") {
        delete agyMcpObj.mcpServers[bridgeName];
        agyMcpDirty = true;
        applied.removed += 1;
      }
    }
  }

  if (agyMcpDirty) {
    await mkdir(path.dirname(agyMcpPath), { recursive: true });
    const tmp = `${agyMcpPath}.${randomBytes(4).toString("hex")}.tmp`;
    await writeFile(tmp, JSON.stringify(agyMcpObj, null, 2) + "\n", { mode: 0o600 });
    await safeRename(tmp, agyMcpPath);
  }
  if (codexTomlDirty && codexTomlText !== null) {
    const tmp = `${codexTomlPath}.${randomBytes(4).toString("hex")}.tmp`;
    await writeFile(tmp, codexTomlText, { mode: 0o600 });
    await safeRename(tmp, codexTomlPath);
  }

  // 3. Global Roles -> ~/.codexhost/roles/<slug>.md
  for (const item of items) {
    if (item.type !== "role" || item.scope !== "global" || item.enabled === false) continue;
    const slug = item.slug || item.id.replace(/^role:/u, "");
    const srcRole = path.join(storeDir, "roles", `${slug}.md`);
    const dstRole = path.join(rolesDir, `${slug}.md`);
    const srcText = await optionalReadText(srcRole);
    if (!srcText) continue;
    const dstText = await optionalReadText(dstRole);
    if (dstText === srcText) continue;
    await mkdir(rolesDir, { recursive: true, mode: 0o700 });
    const tmp = `${dstRole}.${randomBytes(4).toString("hex")}.tmp`;
    await writeFile(tmp, srcText, { mode: 0o600 });
    await safeRename(tmp, dstRole);
    applied.roles += 1;
  }

  // 4. Global Portable Rules -> ~/.gemini/config/rules/ & ~/.agents/rules/
  for (const item of items) {
    if (item.type !== "rule" || item.scope !== "global" || !item.portable) continue;
    const safeName = item.id.replace(/^rule:/u, "").replace(/[^a-zA-Z0-9._-]/gu, "_");
    const srcRule = path.join(storeDir, "rules", `${safeName}.md`);
    const srcText = await optionalReadText(srcRule);
    if (!srcText) continue;
    for (const rulesDir of [path.join(agyConfigDir, "rules"), path.join(home, ".agents", "rules")]) {
      const dst = path.join(rulesDir, `${safeName}.md`);
      if (item.enabled !== false) {
        const cur = await optionalReadText(dst);
        if (cur === srcText) continue;
        await mkdir(rulesDir, { recursive: true });
        await writeFile(dst, srcText, "utf8");
        applied.rules += 1;
      } else if ((await optionalStat(dst))?.isFile()) {
        await rm(dst, { force: true }).catch(() => {});
        applied.removed += 1;
      }
    }
  }

  return applied;
}
