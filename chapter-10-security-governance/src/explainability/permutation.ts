// src/explainability/permutation.ts
import { mulberry32 } from '../util/rng.js';

export interface FeatureImportance { feature: number; drop: number }

/** `predict` receives a matrix (rows = examples) and returns one prediction per row. `metric(y, predicted)`: the higher, the better. */
export function permutationImportance(
  predict: (X: number[][]) => number[], X: number[][], y: number[],
  metric: (y: number[], predicted: number[]) => number, repetitions = 10, seed = 1
): { base: number; importances: FeatureImportance[] } {
  if (X.length === 0 || X.length !== y.length) throw new Error('X and y must have the same, non-zero size');
  const rng = mulberry32(seed);
  const base = metric(y, predict(X));
  const d = X[0].length, importances: FeatureImportance[] = [];
  for (let j = 0; j < d; j++) {
    let sum = 0;
    for (let r = 0; r < repetitions; r++) {
      const col = X.map(row => row[j]);
      for (let i = col.length - 1; i > 0; i--) { const k = Math.floor(rng() * (i + 1)); [col[i], col[k]] = [col[k], col[i]]; }
      const Xp = X.map((row, i) => { const c = [...row]; c[j] = col[i]; return c; });
      sum += base - metric(y, predict(Xp));
    }
    importances.push({ feature: j, drop: sum / repetitions });
  }
  return { base, importances: importances.sort((a, b) => b.drop - a.drop) };
}
