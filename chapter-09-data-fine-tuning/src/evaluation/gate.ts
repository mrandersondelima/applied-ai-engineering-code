// src/evaluation/gate.ts
export interface Report { exact: number; validJson: number; general: number; p95Ms: number; costPerThousandUSD: number }
export interface Criteria { gainMin: number; jsonValidMin: number; dropGeneralMax: number; p95MaxMs: number; costMaxPerThousandUSD: number }

export function decidePromotion(base: Report, cand: Report, ci95Improvement: [number, number], c: Criteria) {
  const reasons: string[] = [];
  const improvement = cand.exact - base.exact;
  if (ci95Improvement[0] <= 0) reasons.push(`The improvement is not distinguishable from zero (95% CI ${ci95Improvement[0].toFixed(3)} to ${ci95Improvement[1].toFixed(3)})`);
  if (improvement < c.gainMin) reasons.push(`Gain of ${(improvement * 100).toFixed(1)} points is below the minimum of ${(c.gainMin * 100).toFixed(1)}`);
  if (cand.validJson < c.jsonValidMin) reasons.push(`Valid JSON ${(cand.validJson * 100).toFixed(1)}% is below ${(c.jsonValidMin * 100).toFixed(1)}%`);
  if (base.general - cand.general > c.dropGeneralMax) reasons.push(`General capabilities dropped ${((base.general - cand.general) * 100).toFixed(1)} points`);
  if (cand.p95Ms > c.p95MaxMs) reasons.push(`p95 of ${cand.p95Ms} ms is above ${c.p95MaxMs} ms`);
  if (cand.costPerThousandUSD > c.costMaxPerThousandUSD) reasons.push(`Cost per thousand of ${cand.costPerThousandUSD} is above the ceiling of ${c.costMaxPerThousandUSD}`);
  return { approved: reasons.length === 0, reasons };
}
