// src/signals.ts
export interface Signal { id: string; severity: 'info' | 'attention' | 'alert'; title: string; evidence: Record<string, number | string>; relatedRisk?: string }

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Robust score (median and MAD): resistant to extreme values. */
export function robustScore(window: number[], x: number) {
  const med = median(window), mad = median(window.map(v => Math.abs(v - med))) || 1e-9;
  return (x - med) / (1.4826 * mad);                           // negative = below normal
}

export function velocitySignal(history: number[], current: number): Signal | null {
  if (history.length < 5) return null;                       // insufficient data: does not decide
  const z = robustScore(history, current);
  if (z <= -3) return { id: 'velocity-drop', severity: 'alert', title: 'Sharp velocity drop', evidence: { current, historicalMedian: median(history), robustScore: +z.toFixed(1) } };
  if (z <= -2) return { id: 'velocity-drop', severity: 'attention', title: 'Velocity below normal', evidence: { current, historicalMedian: median(history), robustScore: +z.toFixed(1) } };
  return null;
}

export function scopeSignal(basePoints: number, currentPoints: number): Signal | null {
  if (basePoints <= 0) return null;
  const growth = (currentPoints - basePoints) / basePoints;
  if (growth >= 0.2) return { id: 'scope-growth', severity: 'alert', title: 'Scope grew by more than 20%', evidence: { basePoints, currentPoints, growthPct: +(100 * growth).toFixed(1) } };
  if (growth >= 0.1) return { id: 'scope-growth', severity: 'attention', title: 'Scope grew by more than 10%', evidence: { basePoints, currentPoints, growthPct: +(100 * growth).toFixed(1) } };
  return null;
}

export interface AgingItem { id: string; title: string; daysInProgress: number; blocked: boolean }
export function agingSignal(items: AgingItem[], p85CycleDays: number): Signal[] {
  return items.filter(i => i.daysInProgress > p85CycleDays).map(i => ({
    id: `aging-${i.id}`, severity: i.blocked || i.daysInProgress > 2 * p85CycleDays ? 'alert' as const : 'attention' as const,
    title: `${i.id} has been in progress for ${i.daysInProgress} days`, evidence: { daysInProgress: i.daysInProgress, p85History: p85CycleDays, blocked: i.blocked ? 'yes' : 'no' }
  }));
}
