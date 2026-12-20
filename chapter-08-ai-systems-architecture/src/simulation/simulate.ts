// src/simulation/simulate.ts
import { LEVELS, generateLoad, mulberry32, type Scenario, type Level } from './model.js';
import type { Strategy } from './strategies.js';

export interface Summary { name: string; modelCostUSD: number; good: number; bad: number; quality: number; avgLatMs: number; p95LatMs: number; callsPerLevel: Record<Level, number>; escalated: number }

/** Same seed = same load, for any strategy (paired comparison). The strategy's draws use a separate stream. */
export function simulate(name: string, strategy: Strategy, scenario: Scenario, seed: number, correlation = 0): Summary {
  const load = generateLoad(scenario, mulberry32(seed));
  const ctx = { rng: mulberry32(seed + 1), correlation };
  let cost = 0, good = 0, escalated = 0;
  const lat: number[] = [];
  const calls: Record<Level, number> = { small: 0, medium: 0, large: 0 };
  for (const r of load) {
    const d = strategy(r, ctx);
    cost += d.costUSD; lat.push(d.latencyMs); if (d.good) good++; if (d.levels.length > 1) escalated++;
    for (const n of d.levels) calls[n]++;
  }
  lat.sort((a, b) => a - b);
  const n = load.length;
  return { name, modelCostUSD: cost, good, bad: n - good, quality: good / n, avgLatMs: lat.reduce((s, x) => s + x, 0) / n, p95LatMs: lat[Math.min(n - 1, Math.ceil(0.95 * n) - 1)], callsPerLevel: calls, escalated };
}

export const totalCostUSD = (r: Summary, errorCostUSD: number) => r.modelCostUSD + r.bad * errorCostUSD;
export const costPerGoodAnswerUSD = (r: Summary) => (r.good === 0 ? Infinity : r.modelCostUSD / r.good);

/** Cost per error at which the two strategies break even. `cheap` has a lower model cost and more bad answers than `expensive`. */
export function breakEven(cheap: Summary, expensive: Summary): number {
  const dBad = cheap.bad - expensive.bad, dCost = expensive.modelCostUSD - cheap.modelCostUSD;
  return dBad <= 0 || dCost <= 0 ? NaN : dCost / dBad;
}

/** Repeats with several seeds and returns the mean and standard deviation of the total cost, to see the simulation noise. */
export function repeat(name: string, strategy: Strategy, scenario: Scenario, seeds: number[], errorCostUSD: number, correlation = 0) {
  const totals = seeds.map(s => totalCostUSD(simulate(name, strategy, scenario, s, correlation), errorCostUSD));
  const mean = totals.reduce((s, x) => s + x, 0) / totals.length;
  const stdDev = Math.sqrt(totals.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(1, totals.length - 1));
  return { name, mean, stdDev };
}

export function report(rs: Summary[], errorCostUSD: number): string {
  const f = (x: number, d = 2) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const lines = rs.map(r => [r.name, f(r.modelCostUSD), f(r.quality * 100, 2) + '%', String(r.bad), f(r.bad * errorCostUSD), f(totalCostUSD(r, errorCostUSD)), `${r.avgLatMs.toFixed(0)}/${r.p95LatMs}`]);
  return [['strategy', 'model cost', 'quality', 'bad', 'error cost', 'total', 'avg/p95 latency (ms)'], ...lines].map(l => l.join(' | ')).join('\n');
}
