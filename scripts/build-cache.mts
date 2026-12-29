import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** Optional persistent disk cache root for CI builds (disabled unless `PETIT_BUILD_CACHE_DIR` is set). */
export function buildCacheRoot(): string | null {
  const dir = process.env.PETIT_BUILD_CACHE_DIR?.trim();
  return dir ? dir : null;
}

export function hashParts(parts: readonly (string | Uint8Array)[]): string {
  const hash = createHash('sha256');
  for (const part of parts) {
    hash.update(part);
    hash.update('\0');
  }
  return hash.digest('hex');
}

export function readCachedBuffer(namespace: string, key: string): Buffer | null {
  const root = buildCacheRoot();
  if (!root) return null;
  try {
    return readFileSync(join(root, namespace, key));
  } catch {
    return null;
  }
}

export function writeCachedBuffer(namespace: string, key: string, data: Uint8Array): void {
  const root = buildCacheRoot();
  if (!root) return;
  const target = join(root, namespace, key);
  const tmp = `${target}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(tmp, data);
    renameSync(tmp, target);
  } catch {
    try { rmSync(tmp, { force: true }); } catch { /* ignore */ }
  }
}
