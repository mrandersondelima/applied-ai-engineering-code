// src/validate.ts  (npm i yaml)
import { parseAllDocuments } from 'yaml';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const sh = promisify(execFile);

export interface Result { ok: boolean; stage: string; detail: string }
const FORBIDDEN = [/privileged:\s*true/, /hostNetwork:\s*true/, /hostPID:\s*true/, /:latest\b/, /runAsUser:\s*0\b/];

export async function validateManifest(yamlText: string): Promise<Result[]> {
  const r: Result[] = [];
  // 1) syntax
  const docs = parseAllDocuments(yamlText);
  const errors = docs.flatMap(d => d.errors.map(e => e.message));
  if (errors.length) return [{ ok: false, stage: 'syntax', detail: errors.join('; ') }];
  r.push({ ok: true, stage: 'syntax', detail: `${docs.length} document(s)` });

  // 2) local rules (fast and deterministic)
  const violations = FORBIDDEN.filter(rx => rx.test(yamlText)).map(rx => rx.source);
  r.push({ ok: violations.length === 0, stage: 'local-rules', detail: violations.length ? `forbidden patterns: ${violations.join(', ')}` : 'ok' });
  if (violations.length) return r;

  // 3) validation on the API server, applying nothing
  const dir = await mkdtemp(join(tmpdir(), 'm-')); const file = join(dir, 'm.yaml'); await writeFile(file, yamlText);
  try {
    const { stdout } = await sh('kubectl', ['apply', '--dry-run=server', '-f', file], { timeout: 30_000 });
    r.push({ ok: true, stage: 'dry-run-server', detail: stdout.trim() });
  } catch (e: any) { r.push({ ok: false, stage: 'dry-run-server', detail: String(e.stderr ?? e.message).slice(0, 800) }); }
  return r;
}
