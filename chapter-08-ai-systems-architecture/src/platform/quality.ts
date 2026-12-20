// src/platform/quality.ts
export interface QualitySample { id: string; intent: string; score?: number; signals: { askedHuman?: boolean; rephrased?: boolean; thumbsDown?: boolean } }

/** Rate of negative signals per intent. A simple number that already points to where to investigate. */
export function negativeRateByIntent(samples: QualitySample[]): Record<string, number> {
  const by: Record<string, { n: number; neg: number }> = {};
  for (const a of samples) {
    const g = (by[a.intent] ??= { n: 0, neg: 0 }); g.n++;
    if (a.signals.askedHuman || a.signals.rephrased || a.signals.thumbsDown) g.neg++;
  }
  return Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.neg / v.n]));
}

/** Stratified sampling: takes up to `perGroup` items per intent, prioritizing those with a negative signal. */
export function sampleForReview(samples: QualitySample[], perGroup: number): QualitySample[] {
  const groups = new Map<string, QualitySample[]>();
  for (const a of samples) groups.set(a.intent, [...(groups.get(a.intent) ?? []), a]);
  const neg = (a: QualitySample) => (a.signals.askedHuman || a.signals.rephrased || a.signals.thumbsDown ? 1 : 0);
  return [...groups.values()].flatMap(g => [...g].sort((x, y) => neg(y) - neg(x)).slice(0, perGroup));
}

/** Simple drift: the relative difference between the current mean and the reference mean. */
export function relativeDrift(reference: number[], current: number[]): number {
  const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / (v.length || 1);
  const r = mean(reference);
  return r === 0 ? (mean(current) === 0 ? 0 : Infinity) : (mean(current) - r) / r;
}
