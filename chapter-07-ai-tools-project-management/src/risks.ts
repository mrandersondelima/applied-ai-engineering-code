// src/risks.ts
import * as z from 'zod/v4';

export const Category = z.enum(['technical', 'schedule', 'cost', 'scope', 'people', 'vendor', 'legal', 'security', 'business']);
export const Response = z.enum(['avoid', 'mitigate', 'transfer', 'accept']);

export const Risk = z.object({
  id: z.string(),
  description: z.string().min(20),                  // cause → event → effect
  category: Category,
  probability: z.number().int().min(1).max(5),
  impact: z.number().int().min(1).max(5),
  response: Response,
  mitigation: z.string().min(10),
  contingency: z.string().default(''),
  trigger: z.string().default(''),
  owner: z.string().min(1),
  status: z.enum(['open', 'mitigating', 'occurred', 'closed']).default('open'),
  nextReview: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  financialImpact: z.number().nonnegative().optional()      // in currency, for the expected value
});
export type RiskT = z.infer<typeof Risk>;

export const score = (r: Pick<RiskT, 'probability' | 'impact'>) => r.probability * r.impact;

export function level(p: number): 'low' | 'medium' | 'high' | 'critical' {
  return p >= 15 ? 'critical' : p >= 10 ? 'high' : p >= 5 ? 'medium' : 'low';
}

/** Expected monetary value: probability × financial impact. Maps the 1-5 scale to percentages. */
const PROB = { 1: 0.05, 2: 0.15, 3: 0.3, 4: 0.5, 5: 0.75 } as const;
export const emv = (r: RiskT) => r.financialImpact === undefined ? null : +(PROB[r.probability as 1 | 2 | 3 | 4 | 5] * r.financialImpact).toFixed(2);

/** 5x5 heat matrix: count of open risks by (probability, impact). */
export function matrix(risks: RiskT[]) {
  const m = Array.from({ length: 5 }, () => Array(5).fill(0) as number[]);
  for (const r of risks.filter(x => x.status !== 'closed')) m[5 - r.probability][r.impact - 1]++;     // row 0 = probability 5
  return m;
}

export function overdueRisks(risks: RiskT[], today = new Date().toISOString().slice(0, 10)) {
  return risks.filter(r => r.status !== 'closed' && r.nextReview < today);
}
