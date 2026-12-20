export function pipelineBottlenecks(runs: { job: string; seconds: number; cacheHit?: boolean }[]) {
  const by = new Map<string, number[]>();
  for (const e of runs) by.set(e.job, [...(by.get(e.job) ?? []), e.seconds]);
  const p = (v: number[], q: number) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(q * v.length))];
  return [...by].map(([job, v]) => ({ job, p50: p(v, 0.5), p95: p(v, 0.95), n: v.length, variability: +(p(v, 0.95) / Math.max(1, p(v, 0.5))).toFixed(2) }))
    .sort((a, b) => b.p50 - a.p50);
}
