// src/cost-forecast.ts
export function projectMonth(spendPerDay: number[], daysInMonth: number) {
  const n = spendPerDay.length, accumulated = spendPerDay.reduce((s, v) => s + v, 0);
  const recent = spendPerDay.slice(-7), pace = recent.reduce((s, v) => s + v, 0) / Math.max(1, recent.length);
  const remaining = Math.max(0, daysInMonth - n);
  const forecast = accumulated + pace * remaining;
  // simple band based on recent variability
  const deviation = Math.sqrt(recent.reduce((s, v) => s + (v - pace) ** 2, 0) / Math.max(1, recent.length));
  return { accumulated: +accumulated.toFixed(2), forecast: +forecast.toFixed(2), min: +(accumulated + Math.max(0, pace - 2 * deviation) * remaining).toFixed(2), max: +(accumulated + (pace + 2 * deviation) * remaining).toFixed(2) };
}

export function budgetAlert(proj: ReturnType<typeof projectMonth>, budget: number) {
  if (proj.min > budget) return { level: 'critical', msg: `Even in the optimistic scenario (${proj.min}) the budget ${budget} will be exceeded` };
  if (proj.forecast > budget) return { level: 'alert', msg: `Forecast ${proj.forecast} exceeds the budget ${budget}` };
  if (proj.max > budget) return { level: 'warning', msg: `Pessimistic scenario (${proj.max}) exceeds the budget` };
  return { level: 'ok', msg: 'Within budget' };
}
