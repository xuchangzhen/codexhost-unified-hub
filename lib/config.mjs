import os from "node:os";
import path from "node:path";

/**
 * Resolve runtime configuration from environment variables with safe defaults.
 * Never stores or logs credentials or tokens.
 */
export function resolveConfig(env = process.env) {
  const home =
    env.CODEXHOST_HOME ||
    (process.platform === "win32"
      ? env.USERPROFILE || os.homedir() || env.HOME
      : env.HOME || os.homedir());
  const codexHostDataDir = env.CODEXHOST_DATA_DIR || path.join(home, ".codexhost");
  const syncDataDir = env.CODEXHOST_SYNC_DATA_DIR || path.join(codexHostDataDir, "session-sync");
  const geminiConfigDir = env.GEMINI_CONFIG_DIR || path.join(home, ".gemini", "config");
  const agyHome = env.AGY_HOME || path.join(home, ".gemini", "antigravity-cli");
  const agyDesktopHome = env.AGY_DESKTOP_HOME || path.join(home, ".gemini", "antigravity");
  const agyHooksPath = env.AGY_HOOKS_PATH || path.join(geminiConfigDir, "hooks.json");
  const agyProjectsDir = env.AGY_PROJECTS_DIR || path.join(geminiConfigDir, "projects");
  const desktopAppSupportDir =
    env.AGY_DESKTOP_APP_SUPPORT_DIR ||
    (process.platform === "darwin"
      ? path.join(home, "Library", "Application Support", "Antigravity")
      : process.platform === "win32"
        ? path.join(env.APPDATA || path.join(home, "AppData", "Roaming"), "Antigravity")
        : path.join(home, ".config", "Antigravity"));

  return {
    home,
    codexHostDataDir,
    clientHostsDir: path.join(codexHostDataDir, "client-hosts"),
    mappingThreadsDir: path.join(codexHostDataDir, "mapping-store", "threads"),
    syncDataDir,
    backupsDir: path.join(syncDataDir, "backups"),
    conflictBackupsDir: path.join(syncDataDir, "conflict-backups"),
    statePath: path.join(syncDataDir, "state.json"),
    projectsMapPath: path.join(syncDataDir, "projects-map.json"),
    socketPath:
      env.CODEXHOST_SYNC_SOCKET ||
      (process.platform === "win32"
        ? "\\\\.\\pipe\\codexhost-session-sync"
        : path.join(syncDataDir, "notify.sock")),
    pidPath: path.join(syncDataDir, "daemon.pid"),

    // Shared Gemini / Antigravity config
    geminiConfigDir,
    agyProjectsDir,
    agyHooksPath,

    // Antigravity CLI (~/.gemini/antigravity-cli)
    agyHome,
    agyConversationsDir: path.join(agyHome, "conversations"),
    agySummariesDbPath: path.join(agyHome, "conversation_summaries.db"),
    agyBrainDir: path.join(agyHome, "brain"),
    agyAnnotationsDir: path.join(agyHome, "annotations"),
    agyChapterTitlesDir: path.join(agyHome, "chapter_titles"),
    agyPresenceDir: path.join(agyHome, "presence"),
    agySummariesProtoPath: path.join(agyHome, "jetbox_summaries_proto.pb"),

    // Antigravity Desktop 2.0 (~/.gemini/antigravity)
    agyDesktopHome,
    agyDesktopConversationsDir: path.join(agyDesktopHome, "conversations"),
    agyDesktopSummariesDbPath: path.join(agyDesktopHome, "conversation_summaries.db"),
    agyDesktopBrainDir: path.join(agyDesktopHome, "brain"),
    agyDesktopAnnotationsDir: path.join(agyDesktopHome, "annotations"),
    agyDesktopChapterTitlesDir: path.join(agyDesktopHome, "chapter_titles"),
    agyDesktopPresenceDir: path.join(agyDesktopHome, "presence"),
    agyDesktopSummariesProtoPath: path.join(agyDesktopHome, "agyhub_summaries_proto.pb"),
    desktopAppSupportDir,
    desktopAppStoragePath: path.join(desktopAppSupportDir, "app_storage.json"),

    // Feature toggles
    enableDesktopBridge: env.CODEXHOST_SYNC_DESKTOP_BRIDGE !== "0",
    enableReverseDesktopSync: env.CODEXHOST_SYNC_REVERSE_DESKTOP !== "0",
    enableProjectSync: env.CODEXHOST_SYNC_PROJECTS !== "0",

    // Timings
    debounceMs: parsePositiveInt(env.CODEXHOST_SYNC_DEBOUNCE_MS, 1_500),
    pollIntervalMs: parsePositiveInt(env.CODEXHOST_SYNC_POLL_MS, 30_000),
    retryBaseMs: parsePositiveInt(env.CODEXHOST_SYNC_RETRY_BASE_MS, 3_000),
    retryMaxMs: parsePositiveInt(env.CODEXHOST_SYNC_RETRY_MAX_MS, 60_000),
    unavailableHarnessTtlMs: parsePositiveInt(env.CODEXHOST_SYNC_UNAVAILABLE_TTL_MS, 300_000),
    hostReconnectBaseMs: parsePositiveInt(env.CODEXHOST_SYNC_RECONNECT_BASE_MS, 1_500),
    hostReconnectMaxMs: parsePositiveInt(env.CODEXHOST_SYNC_RECONNECT_MAX_MS, 30_000),
    selfWriteCooldownMs: parsePositiveInt(env.CODEXHOST_SYNC_SELF_WRITE_COOLDOWN_MS, 4_000),
    enabledHarnesses: env.CODEXHOST_SYNC_HARNESSES
      ? env.CODEXHOST_SYNC_HARNESSES.split(",").map((s) => s.trim()).filter(Boolean)
      : null,
  };
}

function parsePositiveInt(raw, fallback) {
  if (raw === undefined || raw === null || raw === "") return fallback;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
}
