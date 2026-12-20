// src/correlation.ts: Pearson correlation with lags
const pearson = (a: number[], b: number[]) => {
  const n = Math.min(a.length, b.length); if (n < 5) return 0;
  const ma = a.slice(0, n).reduce((s, v) => s + v, 0) / n, mb = b.slice(0, n).reduce((s, v) => s + v, 0) / n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
  return num / (Math.sqrt(da * db) || 1);
};

export function correlate(target: number[], candidates: Record<string, number[]>, maxLag = 5) {
  const res: { metric: string; r: number; lag: number }[] = [];
  for (const [name, series] of Object.entries(candidates)) {
    let best = { r: 0, lag: 0 };
    for (let d = -maxLag; d <= maxLag; d++) {
      const a = d >= 0 ? target.slice(d) : target, b = d >= 0 ? series : series.slice(-d);
      const r = pearson(a, b); if (Math.abs(r) > Math.abs(best.r)) best = { r: +r.toFixed(2), lag: d };
    }
    res.push({ metric: name, ...best });
  }
  return res.sort((x, y) => Math.abs(y.r) - Math.abs(x.r)).slice(0, 5);
}
