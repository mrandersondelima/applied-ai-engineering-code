// src/fairness/proxy.ts
/** Pearson correlation. Returns 0 if one of the vectors does not vary. */
export function correlation(x: number[], y: number[]): number {
  if (x.length !== y.length || x.length < 2) throw new Error('Vectors must have the same size (minimum 2)');
  const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { const dx = x[i] - mx, dy = y[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
  return sxx === 0 || syy === 0 ? 0 : sxy / Math.sqrt(sxx * syy);
}
// correlation([1,2,3],[2,4,6]) = 1;  correlation([1,2,3],[3,2,1]) = -1
