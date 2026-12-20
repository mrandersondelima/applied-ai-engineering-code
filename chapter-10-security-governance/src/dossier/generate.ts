// src/dossier/generate.ts
import { Check } from './consolidate.js';
import { GroupMetrics, compare, passesFourFifths } from '../fairness/metrics.js';
import { Indicators, rubberStampAlerts } from '../human/oversight.js';
import { VendorResult } from '../legal/vendor.js';

export function screeningChecks(input: {
  metricsA?: GroupMetrics; metricsB?: GroupMetrics;
  tprDifferenceLimit: number;
  oversight?: Indicators;
  vendor?: VendorResult;
  invarianceRate?: number; // % of decisions that change when the name is swapped (section 10.3)
}): Check[] {
  const cs: Check[] = [];

  if (input.metricsA && input.metricsB) {
    const c = compare(input.metricsA, input.metricsB);
    cs.push({ id: 'FAIRNESS-4-5', area: 'fairness', severity: 'blocking', description: 'Impact ratio >= 0.80',
      status: passesFourFifths(c.impactRatio) ? 'passed' : 'failed', detail: `ratio ${c.impactRatio.toFixed(2)}` });
    cs.push({ id: 'FAIRNESS-TPR', area: 'fairness', severity: 'blocking', description: `Absolute TPR difference <= ${input.tprDifferenceLimit}`,
      status: Math.abs(c.tprDifference) <= input.tprDifferenceLimit ? 'passed' : 'failed', detail: `difference ${c.tprDifference.toFixed(3)}` });
  } else {
    cs.push({ id: 'FAIRNESS-4-5', area: 'fairness', severity: 'blocking', description: 'Impact ratio >= 0.80', status: 'no_evidence' });
    cs.push({ id: 'FAIRNESS-TPR', area: 'fairness', severity: 'blocking', description: 'Equality of opportunity', status: 'no_evidence' });
  }

  if (input.invarianceRate === undefined) cs.push({ id: 'EXPL-SUBST', area: 'explainability', severity: 'blocking', description: 'Name substitution test', status: 'no_evidence' });
  else cs.push({ id: 'EXPL-SUBST', area: 'explainability', severity: 'blocking', description: 'Fewer than 2% of decisions change when the name is swapped',
    status: input.invarianceRate < 0.02 ? 'passed' : 'failed', detail: `${(input.invarianceRate * 100).toFixed(1)}%` });

  if (!input.oversight) cs.push({ id: 'HUM-OVERSIGHT', area: 'oversight', severity: 'condition', description: 'Human oversight measured', status: 'no_evidence' });
  else {
    const alerts = rubberStampAlerts(input.oversight);
    cs.push({ id: 'HUM-OVERSIGHT', area: 'oversight', severity: 'condition', description: 'No signs of facade oversight',
      status: alerts.length === 0 ? 'passed' : 'failed', detail: alerts.join('; ') || undefined });
  }

  if (!input.vendor) cs.push({ id: 'LEGAL-VENDOR', area: 'legal', severity: 'blocking', description: 'Vendor assessed', status: 'no_evidence' });
  else cs.push({ id: 'LEGAL-VENDOR', area: 'legal', severity: 'blocking', description: 'No contractual blockers',
    status: input.vendor.blocking.length === 0 ? 'passed' : 'failed', detail: input.vendor.blocking.join('; ') || undefined });

  return cs;
}
