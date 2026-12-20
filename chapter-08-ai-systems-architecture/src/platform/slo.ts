// src/platform/slo.ts
export interface Window { total: number; bad: number }
/** Fraction of the error budget consumed: bad / (total * (1 - slo)). Above 1 = SLO violated in the window. */
export function budgetConsumption(j: Window, slo: number): number {
  if (slo <= 0 || slo >= 1) throw new Error('The SLO must be between 0 and 1 (exclusive)');
  if (j.total === 0) return 0;
  return j.bad / (j.total * (1 - slo));
}
/** Burn rate: how many times faster than the "allowed" pace we are burning the budget. */
export function burnRate(shortWindow: Window, slo: number): number {
  if (shortWindow.total === 0) return 0;
  return (shortWindow.bad / shortWindow.total) / (1 - slo);
}
/** Two-window alert: the short one confirms it is still happening, the long one confirms it is relevant. */
export const shouldAlert = (short: Window, long: Window, slo: number, threshold: number) => burnRate(short, slo) >= threshold && burnRate(long, slo) >= threshold;
