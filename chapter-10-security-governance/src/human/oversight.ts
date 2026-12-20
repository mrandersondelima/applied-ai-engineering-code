// src/human/oversight.ts
export interface Review { id: string; planted: boolean; humanDecision: 'approved' | 'corrected'; seconds: number }

export interface Indicators { n: number; approvalRate: number; planted: number; detectionRate: number | null; medianSeconds: number }

export function oversightIndicators(rs: Review[]): Indicators {
  const n = rs.length;
  const approved = rs.filter(r => r.humanDecision === 'approved').length;
  const planted = rs.filter(r => r.planted);
  const caught = planted.filter(r => r.humanDecision === 'corrected').length;
  const t = rs.map(r => r.seconds).sort((a, b) => a - b);
  const median = n === 0 ? 0 : n % 2 === 1 ? t[(n - 1) / 2] : (t[n / 2 - 1] + t[n / 2]) / 2;
  return { n, approvalRate: n === 0 ? 0 : approved / n, planted: planted.length, detectionRate: planted.length === 0 ? null : caught / planted.length, medianSeconds: median };
}

export interface OversightLimits { approvalMax: number; detectionMin: number; medianMinSeconds: number }
export const DEFAULT_LIMITS: OversightLimits = { approvalMax: 0.97, detectionMin: 0.7, medianMinSeconds: 8 };

/** Signs that the oversight has become a rubber stamp. The limits must be calibrated per task. */
export function rubberStampAlerts(i: Indicators, l: OversightLimits = DEFAULT_LIMITS): string[] {
  const a: string[] = [];
  if (i.approvalRate > l.approvalMax) a.push(`Approval of ${(i.approvalRate * 100).toFixed(1)}% above ${(l.approvalMax * 100).toFixed(0)}%`);
  if (i.detectionRate === null) a.push('No planted errors: the oversight is not being tested');
  else if (i.detectionRate < l.detectionMin) a.push(`Detection of planted errors of ${(i.detectionRate * 100).toFixed(0)}%, below ${(l.detectionMin * 100).toFixed(0)}%`);
  if (i.medianSeconds < l.medianMinSeconds) a.push(`Median of ${i.medianSeconds}s per case, below ${l.medianMinSeconds}s`);
  return a;
}
