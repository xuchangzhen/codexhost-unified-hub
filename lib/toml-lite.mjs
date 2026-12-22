/**
 * Lightweight, zero-dependency, non-destructive TOML helper specifically for
 * reading and safely updating Codex `~/.codex/config.toml` (`[mcp_servers.*]` and `[plugins]`)
 * without disturbing comments, `[hooks]`, or existing credentials.
 */

const SECRET_KEY_RE = /(token|secret|key|password|passwd|auth|cookie|credential|private)/iu;

export function isSensitiveKey(key) {
  return SECRET_KEY_RE.test(String(key ?? ""));
}

function unquoteTomlString(raw) {
  const s = raw.trim();
  if (s.startsWith('"') && s.endsWith('"') && s.length >= 2) {
    try {
      return JSON.parse(s);
    } catch {
      return s.slice(1, -1);
    }
  }
  if (s.startsWith("'") && s.endsWith("'") && s.length >= 2) {
    return s.slice(1, -1);
  }
  return s;
}

function parseTomlValue(raw) {
  const s = raw.trim();
  if (!s) return "";
  if (s === "true") return true;
  if (s === "false") return false;
  if (/^-?\d+(?:\.\d+)?$/u.test(s)) return Number(s);
  if (s.startsWith('"') || s.startsWith("'")) return unquoteTomlString(s);
  if (s.startsWith("[") && s.endsWith("]")) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    const items = [];
    let cur = "";
    let quote = null;
    let esc = false;
    for (let i = 0; i < inner.length; i++) {
      const ch = inner[i];
      if (esc) {
        cur += ch;
        esc = false;
        continue;
      }
      if (ch === "\\" && quote === '"') {
        cur += ch;
        esc = true;
        continue;
      }
      if (quote) {
        cur += ch;
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        cur += ch;
        continue;
      }
      if (ch === ",") {
        if (cur.trim()) items.push(parseTomlValue(cur));
        cur = "";
        continue;
      }
      cur += ch;
    }
    if (cur.trim()) items.push(parseTomlValue(cur));
    return items;
  }
  if (s.startsWith("{") && s.endsWith("}")) {
    const inner = s.slice(1, -1).trim();
    const obj = {};
    if (!inner) return obj;
    for (const part of inner.split(",")) {
      const eq = part.indexOf("=");
      if (eq === -1) continue;
      const k = unquoteTomlString(part.slice(0, eq).trim());
      obj[k] = parseTomlValue(part.slice(eq + 1));
    }
    return obj;
  }
  return s;
}

function stripInlineComment(line) {
  let quote = null;
  let esc = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (esc) {
      esc = false;
      continue;
    }
    if (ch === "\\" && quote === '"') {
      esc = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === "#") {
      return line.slice(0, i);
    }
  }
  return line;
}

function parseHeaderSegments(headerBody) {
  const segments = [];
  let cur = "";
  let quote = null;
  for (let i = 0; i < headerBody.length; i++) {
    const ch = headerBody[i];
    if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === ".") {
      segments.push(unquoteTomlString(cur.trim()));
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) segments.push(unquoteTomlString(cur.trim()));
  return segments;
}

/**
 * Parse `[mcp_servers.*]` and `[plugins.*]` from Codex config.toml safely.
 * Redacts sensitive `env` values while preserving key names.
 */
export function parseCodexConfigToml(content) {
  const mcpServers = {};
  const plugins = {};
  const lines = String(content ?? "").split(/\r?\n/u);
  let currentSegments = [];

  for (let i = 0; i < lines.length; i++) {
    const cleaned = stripInlineComment(lines[i]).trim();
    if (!cleaned) continue;

    if (cleaned.startsWith("[") && cleaned.endsWith("]") && !cleaned.startsWith("[[")) {
      currentSegments = parseHeaderSegments(cleaned.slice(1, -1).trim());
      if (currentSegments[0] === "mcp_servers" && currentSegments[1]) {
        const name = currentSegments[1];
        mcpServers[name] ??= { name, enabled: true, envKeys: [], envVars: [] };
      }
      if (currentSegments[0] === "plugins" && currentSegments[1]) {
        const name = currentSegments[1];
        plugins[name] ??= { name, enabled: true };
      }
      continue;
    }

    const eq = cleaned.indexOf("=");
    if (eq === -1) continue;
    const rawKey = unquoteTomlString(cleaned.slice(0, eq).trim());
    let rawVal = cleaned.slice(eq + 1).trim();

    // Support multiline array values
    while (rawVal.startsWith("[") && !rawVal.endsWith("]") && i + 1 < lines.length) {
      i += 1;
      rawVal += " " + stripInlineComment(lines[i]).trim();
    }

    const val = parseTomlValue(rawVal);

    if (currentSegments[0] === "mcp_servers" && currentSegments[1]) {
      const name = currentSegments[1];
      const entry = (mcpServers[name] ??= { name, enabled: true, envKeys: [], envVars: [] });
      if (currentSegments[2] === "env") {
        if (!entry.envKeys.includes(rawKey)) entry.envKeys.push(rawKey);
        if (!isSensitiveKey(rawKey) && typeof val === "string") {
          entry.safeEnv ??= {};
          entry.safeEnv[rawKey] = val;
        }
      } else if (currentSegments.length === 2) {
        if (rawKey === "command" && typeof val === "string") entry.command = val;
        else if (rawKey === "args" && Array.isArray(val)) entry.args = val.map(String);
        else if (rawKey === "url" && typeof val === "string") entry.url = val;
        else if (rawKey === "enabled" && typeof val === "boolean") entry.enabled = val;
        else if (rawKey === "env_vars" && Array.isArray(val)) entry.envVars = val.map(String);
        else if (rawKey === "env" && val && typeof val === "object") {
          for (const [ek, ev] of Object.entries(val)) {
            if (!entry.envKeys.includes(ek)) entry.envKeys.push(ek);
            if (!isSensitiveKey(ek) && typeof ev === "string") {
              entry.safeEnv ??= {};
              entry.safeEnv[ek] = ev;
            }
          }
        }
      }
    } else if (currentSegments[0] === "plugins") {
      if (currentSegments.length === 1 && typeof val === "boolean") {
        plugins[rawKey] = { name: rawKey, enabled: val };
      } else if (currentSegments.length >= 2) {
        const pluginKey = currentSegments.slice(1).join(".");
        plugins[pluginKey] ??= { name: pluginKey, enabled: true };
        if (rawKey === "enabled" && typeof val === "boolean") {
          plugins[pluginKey].enabled = val;
        }
      }
    }
  }

  return { mcpServers, plugins };
}

function formatTomlKey(name) {
  return /^[A-Za-z0-9_-]+$/u.test(name) ? name : JSON.stringify(name);
}

/**
 * Non-destructively upsert or remove a `[mcp_servers.<name>]` block in Codex config.toml.
 * Preserves all other sections, comments, and unrelated keys verbatim.
 */
export function upsertCodexMcpServerToml(content, serverName, spec) {
  const lines = String(content ?? "").split(/\r?\n/u);
  const targetKey = serverName;
  const out = [];
  let skipping = false;

  for (let i = 0; i < lines.length; i++) {
    const cleaned = stripInlineComment(lines[i]).trim();
    if (cleaned.startsWith("[") && cleaned.endsWith("]") && !cleaned.startsWith("[[")) {
      const segs = parseHeaderSegments(cleaned.slice(1, -1).trim());
      if (segs[0] === "mcp_servers" && segs[1] === targetKey) {
        skipping = true;
        continue;
      }
      skipping = false;
    }
    if (!skipping) {
      out.push(lines[i]);
    }
  }

  // Trim trailing blank lines cleanly before appending updated block
  while (out.length > 0 && out[out.length - 1].trim() === "") {
    out.pop();
  }

  if (spec) {
    if (out.length > 0) out.push("");
    out.push(`[mcp_servers.${formatTomlKey(targetKey)}]`);
    if (spec.url) {
      out.push(`url = ${JSON.stringify(spec.url)}`);
    } else if (spec.command) {
      out.push(`command = ${JSON.stringify(spec.command)}`);
      if (Array.isArray(spec.args) && spec.args.length > 0) {
        out.push(`args = [${spec.args.map((a) => JSON.stringify(String(a))).join(", ")}]`);
      }
    }
    if (spec.enabled === false) {
      out.push("enabled = false");
    }
    if (Array.isArray(spec.envVars) && spec.envVars.length > 0) {
      out.push(`env_vars = [${spec.envVars.map((v) => JSON.stringify(String(v))).join(", ")}]`);
    }
  }

  return out.join("\n") + "\n";
}
