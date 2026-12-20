// evals/metrics.ts
export function precisionCoverage<T>(expected: T[], obtained: T[], same: (a: T, b: T) => boolean) {
  const hits = obtained.filter(o => expected.some(e => same(o, e))).length;
  const found = expected.filter(e => obtained.some(o => same(o, e))).length;
  return { precision: obtained.length ? +(hits / obtained.length).toFixed(3) : 1, coverage: expected.length ? +(found / expected.length).toFixed(3) : 1, inventions: obtained.length - hits };
}
