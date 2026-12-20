// src/explainability/shapley.ts
/** Exact Shapley values (use only with few attributes). `f` receives which attributes are "present" (the absent ones take the reference). */
export function exactShapley(f: (present: boolean[]) => number, d: number): number[] {
  if (d < 1 || d > 10) throw new Error('Exact Shapley only for 1 to 10 attributes');
  const cache = new Map<number, number>();
  const v = (mask: number) => {
    let r = cache.get(mask);
    if (r === undefined) { r = f(Array.from({ length: d }, (_, i) => ((mask >> i) & 1) === 1)); cache.set(mask, r); }
    return r;
  };
  const fact: number[] = [1];
  for (let i = 1; i <= d; i++) fact.push(fact[i - 1] * i);
  const popcount = (m: number) => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };
  const phi = new Array<number>(d).fill(0);
  for (let i = 0; i < d; i++) {
    for (let mask = 0; mask < 1 << d; mask++) {
      if ((mask >> i) & 1) continue;
      const s = popcount(mask);
      phi[i] += ((fact[s] * fact[d - s - 1]) / fact[d]) * (v(mask | (1 << i)) - v(mask));
    }
  }
  return phi;
}

/** Shapley of a model for one instance, with absent attributes replaced by the reference values. */
export function modelShapley(model: (x: number[]) => number, x: number[], reference: number[]): number[] {
  return exactShapley(present => model(x.map((v, i) => (present[i] ? v : reference[i]))), x.length);
}
// modelShapley(x => 10*x[0] + 10*x[1] + 20*x[0]*x[1], [1, 1], [0, 0])  ->  [20, 20]
