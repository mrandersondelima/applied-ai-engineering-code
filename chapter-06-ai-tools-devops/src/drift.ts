// src/drift.ts
import { execFile } from 'node:child_process'; import { promisify } from 'node:util';
const sh = promisify(execFile);

export async function detectDrift(dir: string) {
  try { await sh('terraform', ['plan', '-refresh-only', '-detailed-exitcode', '-input=false', '-out=drift.bin'], { cwd: dir, timeout: 600_000 }); return { drift: false as const }; }
  catch (e: any) {
    if (e.code !== 2) throw e;                                     // 1 = a real error
    const { stdout } = await sh('terraform', ['show', '-json', 'drift.bin'], { cwd: dir, maxBuffer: 50_000_000 });
    const j = JSON.parse(stdout);
    const changed = (j.resource_drift ?? []).map((d: any) => ({ address: d.address, actions: d.change.actions }));
    return { drift: true as const, changed };
  }
}
