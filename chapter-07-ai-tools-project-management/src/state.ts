// src/state.ts
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { ZodType } from 'zod/v4';

/** Reads and validates; a nonexistent file returns the default value. */
export async function read<T>(path: string, schema: ZodType<T>, fallback: T): Promise<T> {
  try { return schema.parse(JSON.parse(await readFile(path, 'utf8'))); }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return fallback; throw e; }
}
/** Atomic write: writes to a temporary file and renames it (avoids a half-written file if the process crashes). */
export async function write<T>(path: string, schema: ZodType<T>, value: T): Promise<void> {
  const ok = schema.parse(value);
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(ok, null, 2), 'utf8'); await rename(tmp, path);
}
