// src/montecarlo-schedule.ts
import { criticalPath, type Activity } from './schedule.js';
import { createRNG, percentile, triangular } from './random.js';

export interface ThreePoint { id: string; optimistic: number; likely: number; pessimistic: number }

export function simulateSchedule(base: Activity[], three: ThreePoint[], rounds = 10_000, seed = 42) {
  const rng = createRNG(seed); const byId = new Map(three.map(t => [t.id, t]));
  for (const a of base) if (!byId.has(a.id)) throw new Error(`Three-point estimates are missing for ${a.id}`);
  const totals: number[] = []; const criticals = new Map<string, number>();
  for (let r = 0; r < rounds; r++) {
    const plan = base.map(a => { const t = byId.get(a.id)!; return { ...a, duration: triangular(rng, t.optimistic, t.likely, t.pessimistic) }; });
    const res = criticalPath(plan);
    totals.push(res.totalDuration);
    for (const x of res.activities) if (x.critical) criticals.set(x.id, (criticals.get(x.id) ?? 0) + 1);
  }
  totals.sort((a, b) => a - b);
  const mean = totals.reduce((s, v) => s + v, 0) / totals.length;
  return {
    rounds, mean: +mean.toFixed(1),
    p50: +percentile(totals, 0.5).toFixed(1), p85: +percentile(totals, 0.85).toFixed(1), p95: +percentile(totals, 0.95).toFixed(1),
    min: +totals[0].toFixed(1), max: +totals.at(-1)!.toFixed(1),
    criticalityIndex: Object.fromEntries(base.map(a => [a.id, +((criticals.get(a.id) ?? 0) / rounds).toFixed(2)]))
  };
}
