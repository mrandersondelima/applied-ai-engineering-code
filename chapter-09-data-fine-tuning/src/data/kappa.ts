// src/data/kappa.ts
export function cohenKappa(a: string[], b: string[]): number {
  if (a.length !== b.length || a.length === 0) throw new Error('The lists must be the same size and not empty');
  const n = a.length, categories = [...new Set([...a, ...b])];
  const po = a.filter((x, i) => x === b[i]).length / n;
  const pe = categories.reduce((s, c) => s + (a.filter(x => x === c).length / n) * (b.filter(x => x === c).length / n), 0);
  return pe === 1 ? 1 : (po - pe) / (1 - pe);
}
