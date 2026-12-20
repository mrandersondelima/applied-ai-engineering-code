// src/lora/demo.ts
type Mat = number[][];
const zeros = (n: number, m: number): Mat => Array.from({ length: n }, () => Array(m).fill(0));
const matVec = (M: Mat, v: number[]) => M.map(l => l.reduce((s, x, j) => s + x * v[j], 0));
const transpose = (M: Mat): Mat => M[0].map((_, j) => M.map(l => l[j]));
const add = (a: number[], b: number[]) => a.map((x, i) => x + b[i]);

function mulberry32(seed: number) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export interface Sample { x: number[]; y: number[] }

export function trainLoRA(W: Mat, data: Sample[], r: number, alpha: number, rate: number, steps: number, seed = 1) {
  const d = W.length, k = W[0].length, scale = alpha / r, rng = mulberry32(seed);
  const A: Mat = Array.from({ length: r }, () => Array.from({ length: k }, () => (rng() - 0.5) * 0.2));   // small and random
  const B: Mat = zeros(d, r);                                                                              // zero: initial ΔW = 0
  const losses: number[] = [];
  for (let p = 0; p <= steps; p++) {
    const gA = zeros(r, k), gB = zeros(d, r); let loss = 0;
    for (const { x, y } of data) {
      const z = matVec(A, x);                                        // A·x  (r)
      const pred = add(matVec(W, x), matVec(B, z).map(v => scale * v));
      const e = pred.map((v, i) => v - y[i]);                        // error (d)
      loss += e.reduce((s, v) => s + v * v, 0);
      const Bte = matVec(transpose(B), e);                           // Bᵀ·e (r)
      for (let i = 0; i < d; i++) for (let j = 0; j < r; j++) gB[i][j] += 2 * scale * e[i] * z[j];
      for (let i = 0; i < r; i++) for (let j = 0; j < k; j++) gA[i][j] += 2 * scale * Bte[i] * x[j];
    }
    losses.push(loss / data.length);
    if (p === steps) break;
    const n = data.length;
    for (let i = 0; i < d; i++) for (let j = 0; j < r; j++) B[i][j] -= rate * gB[i][j] / n;     // W is NEVER updated
    for (let i = 0; i < r; i++) for (let j = 0; j < k; j++) A[i][j] -= rate * gA[i][j] / n;
  }
  const deltaW: Mat = Array.from({ length: d }, (_, i) => Array.from({ length: k }, (_, j) => scale * B[i].reduce((s, b, t) => s + b * A[t][j], 0)));
  return { A, B, deltaW, losses };
}

// Usage: W = identity; target W* = W + [[0.5,-1],[1,-2]] (rank 1)
// const W = [[1,0],[0,1]], target = [[1.5,-1],[1,-1]];
// const data = [[1,0],[0,1],[1,1],[1,-1]].map(x => ({ x, y: matVec(target, x) }));
// const r1 = trainLoRA(W, data, 1, 1, 0.05, 3000);   // expected: final loss close to 0 and deltaW ≈ [[0.5,-1],[1,-2]]
// const target2 = [[2,1],[0,3]];                      // W* - W has rank 2
// r=1 plateaus above zero; r=2 gets close to zero
