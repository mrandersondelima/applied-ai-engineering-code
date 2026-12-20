// src/costs/finops.ts
export interface SpendDay { day: string; system: string; usd: number }

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b), n = s.length;
  return n === 0 ? 0 : n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};

/** Alerts if the last day's spend exceeds `factor` times the median of the previous days (at least 7 days of history). */
export function spendAnomaly(history: SpendDay[], system: string, factor = 2.5): { anomaly: boolean; last: number; median: number } | null {
  const days = history.filter(g => g.system === system).sort((a, b) => a.day.localeCompare(b.day));
  if (days.length < 8) return null;
  const last = days[days.length - 1].usd;
  const base = median(days.slice(0, -1).map(g => g.usd));
  return { anomaly: base > 0 && last > factor * base, last, median: base };
}

export const unitCost = (totalSpend: number, units: number): number => {
  if (units <= 0) throw new Error('Units must be positive');
  return totalSpend / units;
};

/** A simple projection: volume grows `monthlyGrowth` (0.1 = 10%) per month; the unit cost is constant. */
export function project(currentVolume: number, unitCost: number, monthlyGrowth: number, months: number): number[] {
  const r: number[] = [];
  let v = currentVolume;
  for (let m = 1; m <= months; m++) { v *= 1 + monthlyGrowth; r.push(v * unitCost); }
  return r;
}
