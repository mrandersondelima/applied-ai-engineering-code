// src/terraform-copilot.ts
import * as z from 'zod/v4';
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path';
import type { LLM } from './llm.js';

export type Executor = (cmd: string, args: string[], cwd: string) => Promise<{ ok: boolean; output: string }>;

const Output = z.object({ files: z.record(z.string().regex(/^[\w./-]+\.(tf|md|json)$/).refine(p => !p.includes('..')), z.string()) });

const SYSTEM = `You generate Terraform modules. Rules: terraform >= 1.6, provider aws ~> 5.0; owner and env tags mandatory via a variable;
secure by default (encryption, no public access); typed variables with validation; no secrets; no provider{} in the module.
Respond with JSON ONLY: {"files": {"versions.tf": "...", "variables.tf": "...", "main.tf": "...", "outputs.tf": "...", "README.md": "..."}}`;

const STEPS: Array<[string, string[]]> = [
  ['fmt', ['fmt', '-check', '-recursive']],
  ['init', ['init', '-backend=false', '-input=false']],
  ['validate', ['validate']]
];

export async function generateModule(llm: LLM, exec: Executor, request: string, maxRounds = 3) {
  const dir = await mkdtemp(join(tmpdir(), 'tf-'));
  let feedback = '';
  for (let round = 1; round <= maxRounds; round++) {
    const r = await llm.chat([
      { role: 'system', content: SYSTEM },
      { role: 'user', content: `Request: ${request}${feedback ? `\n\nThe previous attempt failed. Fix ONLY this:\n${feedback}` : ''}` }
    ]);
    const parsed = Output.safeParse(JSON.parse(r.content.match(/\{[\s\S]*\}/)?.[0] ?? '{}'));
    if (!parsed.success) { feedback = 'Output does not follow the requested JSON format.'; continue; }

    for (const [name, content] of Object.entries(parsed.data.files)) {
      const target = join(dir, name); await mkdir(dirname(target), { recursive: true }); await writeFile(target, content);
    }
    // deterministic steps
    let failed: string | null = null;
    for (const [name, args] of STEPS) {
      const e = await exec('terraform', args, dir);
      if (!e.ok) { failed = `step ${name}: ${e.output.slice(0, 1500)}`; break; }
    }
    // static policy (Checkov) only if the code is already valid
    if (!failed) {
      const c = await exec('checkov', ['-d', '.', '--quiet', '--compact'], dir);
      if (!c.ok) failed = `step checkov: ${c.output.slice(0, 1500)}`;
    }
    if (!failed) return { ok: true as const, dir, rounds: round, files: Object.keys(parsed.data.files) };
    feedback = failed;
  }
  return { ok: false as const, dir, rounds: maxRounds, lastError: feedback };
}
