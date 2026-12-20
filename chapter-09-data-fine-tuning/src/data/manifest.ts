// src/data/manifest.ts
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { writeFile } from 'node:fs/promises';

export async function sha256File(path: string): Promise<string> {
  const h = createHash('sha256');
  for await (const chunk of createReadStream(path)) h.update(chunk as Buffer);
  return h.digest('hex');
}

export async function writeManifest(dest: string, files: { name: string; path: string; lines: number }[], params: Record<string, unknown>) {
  const items = await Promise.all(files.map(async a => ({ name: a.name, lines: a.lines, sha256: await sha256File(a.path) })));
  await writeFile(dest, JSON.stringify({ generatedAt: new Date().toISOString(), params, files: items }, null, 2));
}
