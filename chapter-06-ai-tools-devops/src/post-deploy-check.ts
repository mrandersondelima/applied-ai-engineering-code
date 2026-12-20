// src/post-deploy-check.ts
export interface Measure { rate5xx: number; p95s: number }
export interface Limits { maxRate5xx: number; maxRatioP95: number; windowMin: number; samples: number }

export async function verifyDeploy(
  read: () => Promise<{ fresh: Measure; base: Measure }>,                 // new version vs. baseline (previous version or an equivalent period)
  l: Limits, sleep: (ms: number) => Promise<void>
): Promise<{ decision: 'promote' | 'revert'; reason: string }> {
  const interval = (l.windowMin * 60_000) / l.samples;
  for (let i = 0; i < l.samples; i++) {
    const { fresh, base } = await read();
    if (fresh.rate5xx > l.maxRate5xx) return { decision: 'revert', reason: `5xx ${(fresh.rate5xx * 100).toFixed(2)}% above the limit ${(l.maxRate5xx * 100).toFixed(2)}%` };
    if (base.p95s > 0 && fresh.p95s / base.p95s > l.maxRatioP95) return { decision: 'revert', reason: `p95 ${(fresh.p95s / base.p95s).toFixed(2)}× the baseline` };
    await sleep(interval);
  }
  return { decision: 'promote', reason: `No violations in ${l.windowMin} min` };
}
