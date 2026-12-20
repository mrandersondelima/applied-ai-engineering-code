// src/agents/reflection.ts
import * as z from 'zod/v4';
import type { LLM } from '../kit/llm.js';

export interface Verification { ok: boolean; problems: string[] }                        // EXTERNAL criterion, by code
export type Checker = (draft: string) => Verification;

const Critique = z.object({ approved: z.boolean(), problems: z.array(z.string()).max(5) });

export async function withReflection(o: { llm: LLM; task: string; checker?: Checker; maxRounds?: number; criteria: string[] }) {
  const max = o.maxRounds ?? 2; let cost = 0, calls = 0;
  const call = async (system: string, user: string) => { const r = await o.llm.chat([{ role: 'system', content: system }, { role: 'user', content: user }]); cost += r.costUSD; calls++; return r.content; };

  let draft = await call('You write Store Plus support answers. Be clear and empathetic.', o.task);
  const history: { round: number; problems: string[] }[] = [];
  for (let round = 1; round <= max; round++) {
    const external = o.checker?.(draft) ?? { ok: true, problems: [] };
    let modelCritique = { approved: true, problems: [] as string[] };
    if (external.ok) {                                                           // only spends the model's critique if the code check passed
      try { modelCritique = Critique.parse(JSON.parse(await call(`You are a reviewer. Evaluate the draft against the criteria: ${o.criteria.join('; ')}. Answer JSON {"approved":bool,"problems":[...]}. Be specific and do not rewrite.`, `Task: ${o.task}\n\nDraft:\n${draft}`))); } catch { /* invalid critique: continue without it */ }
    }
    const problems = [...external.problems, ...(modelCritique.approved ? [] : modelCritique.problems)];
    history.push({ round, problems });
    if (problems.length === 0) return { answer: draft, rounds: round, approved: true, costUSD: cost, llmCalls: calls, history };
    draft = await call('Revise the draft fixing ONLY the problems listed. Keep what is right. Answer only with the revised text.', `Task: ${o.task}\n\nDraft:\n${draft}\n\nProblems:\n- ${problems.join('\n- ')}`);
  }
  const final = o.checker?.(draft) ?? { ok: true, problems: [] };       // revalidates the final result
  return { answer: draft, rounds: max, approved: final.ok, costUSD: cost, llmCalls: calls, history };
}
