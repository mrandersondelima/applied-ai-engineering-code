// src/ai-fix.ts: cycle propose → apply on a temporary branch → revalidate → open PR
import type { LLM } from './llm.js';
import type { Finding } from './findings.js';

export async function tryFix(llm: LLM, a: Finding, file: { path: string; content: string }, repo: {
  apply(path: string, updated: string): Promise<void>; run(cmd: string[]): Promise<{ ok: boolean; output: string }>; revert(): Promise<void>; openPR(t: string, body: string): Promise<string>;
}) {
  const r = await llm.chat([
    { role: 'system', content: 'You fix ONE vulnerability with the smallest possible change. Return the COMPLETE fixed file inside a ``` block, and then one sentence explaining the change. Do not change anything unrelated.' },
    { role: 'user', content: `Finding: ${a.id} — ${a.title}\nLocation: ${a.resource}\n\nFile ${file.path}:\n${file.content}` }
  ]);
  const updated = r.content.match(/```[a-z]*\n([\s\S]*?)```/)?.[1];
  if (!updated || updated.length < file.content.length * 0.5) return { ok: false, reason: 'Empty or drastically smaller proposal (possible truncation)' };
  await repo.apply(file.path, updated);
  const test = await repo.run(['npm', 'test']);
  const scan = await repo.run(['trivy', 'fs', '--scanners', 'vuln,secret,misconfig', '--format', 'json', '.']);
  const vanished = scan.ok && !scan.output.includes(a.id);
  if (!test.ok || !vanished) { await repo.revert(); return { ok: false, reason: !test.ok ? 'Tests failed' : 'Finding persists' }; }
  const url = await repo.openPR(`fix(security): ${a.id}`, `${r.content.split('```').pop()?.trim()}\n\nFinding: ${a.id} — ${a.title}\nAI-generated; human review required.`);
  return { ok: true, pr: url };
}
