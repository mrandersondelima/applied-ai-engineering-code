// src/kit/measurement.ts
export const percentile = (v: number[], p: number) => { if (!v.length) return NaN; const s = [...v].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))]; };

export function summarize(latencies: number[], costs: number[], errors = 0) {
  const n = latencies.length + errors;
  return { calls: n, errors, errorRate: n ? +(errors / n).toFixed(3) : 0, p50: percentile(latencies, 0.5), p95: percentile(latencies, 0.95), p99: percentile(latencies, 0.99), totalCostUSD: +costs.reduce((a, b) => a + b, 0).toFixed(4), avgCostUSD: costs.length ? +(costs.reduce((a, b) => a + b, 0) / costs.length).toFixed(5) : 0 };
}
