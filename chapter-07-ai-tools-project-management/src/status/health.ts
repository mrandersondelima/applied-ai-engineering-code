// src/status/health.ts
export type Color = 'green' | 'yellow' | 'red';
export interface Indicators {
  probDeadline: number;          // 0..1 (from the Monte Carlo simulation)
  scopeGrowth: number;           // 0.12 = 12%
  criticalRisksUnmitigated: number;
  criticalDefects: number;
  spendOverPlan: number;         // 1.05 = 105%
  maxAllocation: number;         // 1.1 = 110%
}
const order: Record<Color, number> = { green: 0, yellow: 1, red: 2 };
const worst = (colors: Color[]) => colors.reduce((a, b) => (order[b] > order[a] ? b : a), 'green' as Color);

export function colorByDimension(i: Indicators): Record<string, { color: Color; value: number; rule: string }> {
  const band = (v: number, greenUpTo: number, yellowUpTo: number, lowerIsBetter = true): Color => lowerIsBetter ? (v < greenUpTo ? 'green' : v < yellowUpTo ? 'yellow' : 'red') : (v >= greenUpTo ? 'green' : v >= yellowUpTo ? 'yellow' : 'red');
  return {
    deadline: { color: band(i.probDeadline, 0.85, 0.5, false), value: i.probDeadline, rule: 'green ≥ 85%; yellow ≥ 50%' },
    scope: { color: band(i.scopeGrowth, 0.1, 0.2), value: i.scopeGrowth, rule: 'green < 10%; yellow < 20%' },
    risks: { color: i.criticalRisksUnmitigated === 0 ? 'green' : i.criticalRisksUnmitigated === 1 ? 'yellow' : 'red', value: i.criticalRisksUnmitigated, rule: 'green = 0; yellow = 1' },
    quality: { color: i.criticalDefects === 0 ? 'green' : i.criticalDefects <= 2 ? 'yellow' : 'red', value: i.criticalDefects, rule: 'green = 0; yellow 1 to 2' },
    budget: { color: i.spendOverPlan <= 1 ? 'green' : i.spendOverPlan <= 1.1 ? 'yellow' : 'red', value: i.spendOverPlan, rule: 'green ≤ 100%; yellow ≤ 110%' },
    team: { color: i.maxAllocation <= 1 ? 'green' : i.maxAllocation <= 1.2 ? 'yellow' : 'red', value: i.maxAllocation, rule: 'green ≤ 100%; yellow ≤ 120%' }
  };
}

export function overallHealth(i: Indicators, manualRaise?: { color: Color; reason: string }) {
  const dims = colorByDimension(i);
  const computed = worst(Object.values(dims).map(d => d.color));
  if (manualRaise && order[manualRaise.color] < order[computed]) throw new Error('The manual color cannot be better than the computed one without a formal review');
  if (manualRaise && !manualRaise.reason.trim()) throw new Error('Provide the reason for the manual color');
  return { color: manualRaise && order[manualRaise.color] > order[computed] ? manualRaise.color : computed, computed, dimensions: dims, manual: manualRaise ?? null };
}
