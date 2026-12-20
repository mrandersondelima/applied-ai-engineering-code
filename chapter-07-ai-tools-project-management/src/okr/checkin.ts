// src/okr/checkin.ts
export interface Checkin { krId: string; at: string; value: number; confidence: number; note?: string }

/** Simple linear forecast to the end of the cycle, from the check-ins (least squares over (days, value)). */
export function forecastFinalValue(checkins: Checkin[], cycleStart: string, cycleEnd: string): { forecast: number; r2: number } | null {
  if (checkins.length < 3) return null;                              // insufficient data
  const t0 = new Date(cycleStart).getTime(), day = 86_400_000;
  const pts = checkins.map(c => ({ x: (new Date(c.at).getTime() - t0) / day, y: c.value }));
  const n = pts.length, sx = pts.reduce((s, p) => s + p.x, 0), sy = pts.reduce((s, p) => s + p.y, 0);
  const sxx = pts.reduce((s, p) => s + p.x * p.x, 0), sxy = pts.reduce((s, p) => s + p.x * p.y, 0);
  const den = n * sxx - sx * sx; if (den === 0) return null;
  const b = (n * sxy - sx * sy) / den, a = (sy - b * sx) / n;
  const mean = sy / n, sst = pts.reduce((s, p) => s + (p.y - mean) ** 2, 0), sse = pts.reduce((s, p) => s + (p.y - (a + b * p.x)) ** 2, 0);
  const xEnd = (new Date(cycleEnd).getTime() - t0) / day;
  return { forecast: +(a + b * xEnd).toFixed(2), r2: sst === 0 ? 1 : +(1 - sse / sst).toFixed(2) };
}
