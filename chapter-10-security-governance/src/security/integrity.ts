// src/security/integrity.ts
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

export async function sha256File(path: string): Promise<string> {
  return createHash('sha256').update(await readFile(path)).digest('hex');
}

/** Checks the artifact against the expected hash, recorded in the inventory. */
export async function verifyArtifact(path: string, expectedHash: string): Promise<void> {
  const actual = await sha256File(path);
  if (actual !== expectedHash.toLowerCase()) throw new Error(`Integrity check failed for ${path}: expected ${expectedHash.slice(0, 12)}..., got ${actual.slice(0, 12)}...`);
}
