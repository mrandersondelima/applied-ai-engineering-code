// src/multi/consensus.ts
import type { LLM } from '../llm.js';
export async function consensus(llms: LLM[], question: string, options: string[]) {
  const votes = await Promise.all(llms.map(async l => {
    const r = await l.chat([
      { role: 'system', content: `Answer ONLY with one of the options: ${options.join(' | ')}` },
      { role: 'user', content: question }
    ]);
    const v = options.find(o => r.content.trim().toLowerCase() === o.toLowerCase());
    return v ?? null;
  }));
  const valid = votes.filter((v): v is string => v !== null);
  const scoreboard = new Map<string, number>();
  for (const v of valid) scoreboard.set(v, (scoreboard.get(v) ?? 0) + 1);
  const sorted = [...scoreboard.entries()].sort((a, b) => b[1] - a[1]);
  const [leader, n] = sorted[0] ?? [null, 0];
  const majority = n > valid.length / 2;
  return { decision: majority ? leader : null, scoreboard: Object.fromEntries(scoreboard), escalateToHuman: !majority };
}
