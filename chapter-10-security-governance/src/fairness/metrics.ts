// src/fairness/metrics.ts
export interface Decision { group: string; actual: 0 | 1; predicted: 0 | 1 }
export interface GroupMetrics { group: string; n: number; baseRate: number; selectionRate: number; tpr: number; fpr: number; precision: number }

const ratio = (a: number, b: number) => (b === 0 ? 0 : a / b);

export function metricsByGroup(rs: Decision[]): GroupMetrics[] {
  const groups = [...new Set(rs.map(r => r.group))];
  return groups.map(g => {
    const x = rs.filter(r => r.group === g);
    const tp = x.filter(r => r.actual === 1 && r.predicted === 1).length;
    const fp = x.filter(r => r.actual === 0 && r.predicted === 1).length;
    const fn = x.filter(r => r.actual === 1 && r.predicted === 0).length;
    const tn = x.filter(r => r.actual === 0 && r.predicted === 0).length;
    return { group: g, n: x.length, baseRate: ratio(tp + fn, x.length), selectionRate: ratio(tp + fp, x.length), tpr: ratio(tp, tp + fn), fpr: ratio(fp, fp + tn), precision: ratio(tp, tp + fp) };
  });
}

/** Compares a group with the reference one (normally the most favored). */
export function compare(ref: GroupMetrics, other: GroupMetrics) {
  return {
    selectionDifference: other.selectionRate - ref.selectionRate,
    impactRatio: ratio(other.selectionRate, ref.selectionRate),
    tprDifference: other.tpr - ref.tpr,
    fprDifference: other.fpr - ref.fpr,
    precisionDifference: other.precision - ref.precision
  };
}

export const passesFourFifths = (impactRatio: number) => impactRatio >= 0.8;

// The classic approximation (Abramowitz and Stegun) of the standard normal distribution function
function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

/** A z-test for the difference between two proportions (two-sided). */
export function twoProportionTest(s1: number, n1: number, s2: number, n2: number) {
  if (n1 === 0 || n2 === 0) throw new Error('Empty groups');
  const p1 = s1 / n1, p2 = s2 / n2, p = (s1 + s2) / (n1 + n2);
  const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
  if (se === 0) return { z: 0, pValue: 1 };
  const z = (p2 - p1) / se;
  return { z, pValue: Math.min(1, 2 * (1 - normalCdf(Math.abs(z)))) };   // the approximation has an error of ~1e-7: without the min, z = 0 would give 1.0000003
}
