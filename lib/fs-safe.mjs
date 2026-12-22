import { randomBytes } from "node:crypto";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const RETRYABLE_RENAME_CODES = new Set(["EPERM", "EACCES", "EBUSY"]);

/**
 * Cross-platform atomic rename with short backoff retries on Windows,
 * where Defender / Explorer / indexers may transiently hold a handle on dst.
 */
export async function safeRename(src, dst, maxRetries = 4) {
  let lastErr;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      await rename(src, dst);
      return;
    } catch (err) {
      lastErr = err;
      if (process.platform !== "win32" || !RETRYABLE_RENAME_CODES.has(err?.code) || attempt === maxRetries) {
        await rm(src, { force: true }).catch(() => {});
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 40 * (attempt + 1)));
    }
  }
  await rm(src, { force: true }).catch(() => {});
  throw lastErr;
}

/**
 * Atomically write text or Buffer to `filePath` via a sibling temp file.
 */
export async function atomicWriteFile(filePath, data, { mode = 0o600, dirMode = 0o700 } = {}) {
  await mkdir(path.dirname(filePath), { recursive: true, mode: dirMode });
  const tmp = `${filePath}.${randomBytes(4).toString("hex")}.tmp`;
  await writeFile(tmp, data, { mode });
  await safeRename(tmp, filePath);
}

/**
 * Atomically write pretty-printed JSON to `filePath`.
 */
export async function atomicWriteJson(filePath, obj, { trailingNewline = false } = {}) {
  const text = JSON.stringify(obj, null, 2) + (trailingNewline ? "\n" : "");
  await atomicWriteFile(filePath, text);
}
