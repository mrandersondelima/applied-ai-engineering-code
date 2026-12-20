// src/optimization/model-router.ts
import type { LLM, Msg, Reply } from '../kit/llm.js';

export type TierName = 'small' | 'medium' | 'large';
export type Complexity = 'simple' | 'medium' | 'hard';
const ORDER: TierName[] = ['small', 'medium', 'large'];
const MAP: Record<Complexity, TierName> = { simple: 'small', medium: 'medium', hard: 'large' };

/** Cheap signals, with no AI, to estimate the difficulty of a question. */
export function estimateComplexity(question: string, o: { tools?: number; hasLongContext?: boolean } = {}): Complexity {
  const words = question.trim().split(/\s+/).filter(Boolean).length;
  let points = 0;
  if (words > 60) points += 2; else if (words > 20) points += 1;
  if (/\b(compare|analy[sz]e|justify|step by step|calculate|why)\b/i.test(question)) points += 2;
  if ((o.tools ?? 0) > 1) points += 1;
  if (o.hasLongContext) points += 1;
  return points >= 4 ? 'hard' : points >= 2 ? 'medium' : 'simple';
}

export class ModelRouter {
  spendUSD = 0; count: Record<TierName, number> = { small: 0, medium: 0, large: 0 };
  constructor(private tiers: Record<TierName, LLM>, private o: { budgetUSD?: number } = {}) {}

  choose(c: Complexity, r: { requireLarge?: boolean } = {}): TierName {
    if (r.requireLarge) return 'large';                                                            // a business rule outranks the budget
    let n = MAP[c];
    if (this.o.budgetUSD !== undefined && this.spendUSD >= this.o.budgetUSD * 0.8) n = ORDER[Math.max(0, ORDER.indexOf(n) - 1)];   // near the ceiling: downgrade one tier
    return n;
  }
  async call(msgs: Msg[], c: Complexity, r: { requireLarge?: boolean } = {}): Promise<{ reply: Reply; tier: TierName }> {
    const tier = this.choose(c, r);
    const reply = await this.tiers[tier].chat(msgs, { temperature: 0 });
    this.spendUSD += reply.costUSD; this.count[tier]++;
    return { reply, tier };
  }
}

/** Cascade: moves up a tier while the check fails. The check should be done by code whenever possible. */
export async function cascade(msgs: Msg[], tiers: { name: TierName; llm: LLM }[], accept: (text: string) => boolean, signal?: AbortSignal) {
  if (!tiers.length) throw new Error('No tier configured');
  const attempts: { tier: TierName; costUSD: number; accepted: boolean }[] = []; let total = 0;
  for (let i = 0; i < tiers.length; i++) {
    const r = await tiers[i].llm.chat(msgs, { signal, temperature: 0 }); total += r.costUSD;
    const ok = accept(r.content); attempts.push({ tier: tiers[i].name, costUSD: r.costUSD, accepted: ok });
    if (ok || i === tiers.length - 1) return { reply: r, finalTier: tiers[i].name, accepted: ok, attempts, totalCostUSD: total };
  }
  throw new Error('unreachable');
}
