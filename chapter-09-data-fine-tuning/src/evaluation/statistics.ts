// src/evaluation/statistics.ts
export function mulberry32(seed: number) {
  let a = seed | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function wilson(successes: number, n: number, z = 1.96): [number, number] {
  if (n === 0) return [0, 1];
  const p = successes / n, z2 = z * z, d = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / d;
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / d;
  return [Math.max(0, center - half), Math.min(1, center + half)];
}

/** `a` and `b` are 0/1 vectors (or scores) of the SAME items, in the same order. Difference = mean of b minus mean of a. */
export function pairedBootstrap(a: number[], b: number[], reps = 10_000, seed = 1) {
  if (a.length !== b.length || a.length === 0) throw new Error('Vectors must have the same, non-zero size');
  const n = a.length, rng = mulberry32(seed), d = a.map((x, i) => b[i] - x);
  const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
  const means: number[] = [];
  for (let r = 0; r < reps; r++) { let s = 0; for (let i = 0; i < n; i++) s += d[Math.floor(rng() * n)]; means.push(s / n); }
  means.sort((x, y) => x - y);
  const ci95: [number, number] = [means[Math.floor(0.025 * reps)], means[Math.ceil(0.975 * reps) - 1]];
  return { difference: mean(d), ci95 };
}

function logComb(n: number, k: number): number {
  let s = 0;
  for (let i = 1; i <= k; i++) s += Math.log(n - k + i) - Math.log(i);
  return s;
}

/** Exact McNemar test (two-sided). b: only the base got it right. c: only the candidate got it right. */
export function exactMcNemar(b: number, c: number): number {
  const n = b + c;
  if (n === 0) return 1;
  const k = Math.min(b, c);
  let p = 0;
  for (let i = 0; i <= k; i++) p += Math.exp(logComb(n, i) - n * Math.LN2);
  return Math.min(1, 2 * p);
}

export function discordant(base: number[], cand: number[]) {
  let b = 0, c = 0;
  base.forEach((x, i) => { if (x === 1 && cand[i] === 0) b++; else if (x === 0 && cand[i] === 1) c++; });
  return { b, c };
}

export function sizePerGroup(p1: number, p2: number, zAlpha = 1.96, zBeta = 0.84): number {
  if (p1 === p2) throw new Error('Equal rates: size is undefined');
  return Math.ceil(((zAlpha + zBeta) ** 2 * (p1 * (1 - p1) + p2 * (1 - p2))) / (p1 - p2) ** 2);
}
