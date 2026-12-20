// src/detector.ts
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Robust score: |x - median| / (1.4826 * MAD). Values above ~4 are strong candidates. */
export function robustScore(window: number[], x: number) {
  const med = median(window);
  const mad = median(window.map(v => Math.abs(v - med))) || 1e-9;
  return Math.abs(x - med) / (1.4826 * mad);
}

/** Seasonal baseline: compares the current value with values at the same position in earlier cycles. */
export function seasonalScore(series: number[], period: number, cycles = 4) {
  const i = series.length - 1; const ref: number[] = [];
  for (let c = 1; c <= cycles; c++) { const j = i - c * period; if (j >= 0) ref.push(series[j]); }
  if (ref.length < 2) return 0;
  return robustScore(ref, series[i]);
}

export interface Anomaly { index: number; value: number; score: number }
export function detect(series: number[], opts = { window: 60, limit: 4, minConsecutive: 3 }): Anomaly[] {
  const out: Anomaly[] = []; let consecutive = 0;
  for (let i = opts.window; i < series.length; i++) {
    const e = robustScore(series.slice(i - opts.window, i), series[i]);
    consecutive = e > opts.limit ? consecutive + 1 : 0;
    if (consecutive >= opts.minConsecutive) out.push({ index: i, value: series[i], score: +e.toFixed(1) });   // requires persistence to avoid noise
  }
  return out;
}
