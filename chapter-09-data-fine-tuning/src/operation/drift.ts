// src/operation/drift.ts
/** PSI between two distributions of categories (counts or proportions, in the same order). `eps` avoids log of zero. */
export function psi(expected: number[], observed: number[], eps = 1e-4): number {
  if (expected.length !== observed.length || expected.length === 0) throw new Error('Distributions of different sizes or empty');
  const norm = (v: number[]) => {
    const s = v.reduce((a, b) => a + b, 0);
    if (s <= 0) throw new Error('Distribution with no mass');
    return v.map(x => Math.max(x / s, eps));
  };
  const e = norm(expected), o = norm(observed);
  return e.reduce((sum, ei, i) => sum + (o[i] - ei) * Math.log(o[i] / ei), 0);
}

export const classifyPSI = (v: number) => (v < 0.1 ? 'stable' : v <= 0.25 ? 'moderate' : 'large');
// psi([50, 30, 20], [40, 30, 30]) ~ 0.0629 -> 'stable'
