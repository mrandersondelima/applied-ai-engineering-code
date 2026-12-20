// src/okr/model.ts
import * as z from 'zod/v4';

export const KR = z.object({
  id: z.string(), text: z.string().min(10),
  initial: z.number(), goal: z.number(), current: z.number(),
  unit: z.string().default(''),
  dataSource: z.string().min(3),                          // where the number comes from (required!)
  confidence: z.number().min(0).max(1).default(0.5),      // subjective confidence of hitting the goal
  type: z.enum(['aspirational', 'committed']).default('aspirational')
}).refine(k => k.initial !== k.goal, { message: 'Initial and goal cannot be equal' });

export const Objective = z.object({
  id: z.string(), text: z.string().min(10), cycle: z.string().regex(/^\d{4}-Q[1-4]$/),    // e.g.: 2027-Q1
  owner: z.string(), krs: z.array(KR).min(1).max(5), initiatives: z.array(z.string()).default([])
});
export type KRT = z.infer<typeof KR>; export type ObjectiveT = z.infer<typeof Objective>;

/** Progress from 0 to 1 (it can exceed 1; we clamp it). Works for goals that go up OR down. */
export function krProgress(k: KRT): number {
  const p = (k.current - k.initial) / (k.goal - k.initial);
  return Math.max(0, Math.min(1, p));
}
export const objectiveProgress = (o: ObjectiveT) => o.krs.reduce((s, k) => s + krProgress(k), 0) / o.krs.length;

/** "On track": compares progress with the fraction of the cycle already elapsed. */
export function krStatus(k: KRT, cycleFraction: number): 'ahead' | 'on-track' | 'behind' | 'at-risk' {
  const p = krProgress(k), expected = cycleFraction;
  if (p >= expected + 0.1) return 'ahead';
  if (p >= expected - 0.1) return 'on-track';
  return p >= expected - 0.3 ? 'behind' : 'at-risk';
}
