// src/flow-forecast.ts
import { createRNG, percentile } from './random.js';

/** How many sprints until `remaining` points are completed, drawing from the velocity history. */
export function sprintsUntilDone(history: number[], remaining: number, rounds = 10_000, seed = 7, maxSprints = 100) {
  if (!history.length || history.every(v => v <= 0)) throw new Error('History without deliveries: there is no basis for forecasting');
  const rng = createRNG(seed); const res: number[] = [];
  for (let r = 0; r < rounds; r++) {
    let done = 0, n = 0;
    while (done < remaining && n < maxSprints) { done += history[Math.floor(rng() * history.length)]; n++; }
    res.push(n);
  }
  res.sort((a, b) => a - b);
  const dist = new Map<number, number>(); for (const n of res) dist.set(n, (dist.get(n) ?? 0) + 1);
  return { p50: percentile(res, 0.5), p85: percentile(res, 0.85), p95: percentile(res, 0.95), distribution: [...dist].sort((a, b) => a[0] - b[0]).map(([sprints, c]) => ({ sprints, probability: +(c / rounds).toFixed(3) })) };
}

/** How many items/points will we have completed in `n` sprints? Returns percentiles of the TOTAL (note: the P85 of what is delivered is the value exceeded in 85% of cases). */
export function deliveryInSprints(history: number[], n: number, rounds = 10_000, seed = 11) {
  const rng = createRNG(seed); const res: number[] = [];
  for (let r = 0; r < rounds; r++) { let s = 0; for (let i = 0; i < n; i++) s += history[Math.floor(rng() * history.length)]; res.push(s); }
  res.sort((a, b) => a - b);
  return { p15: percentile(res, 0.15), p50: percentile(res, 0.5), p85: percentile(res, 0.85) };     // with 85% confidence, we deliver at least the P15
}
