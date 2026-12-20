// src/data/balancing.ts
function mulberry32(seed: number) {
  let a = seed | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Shuffles a copy (Fisher-Yates) with a seed: reproducible. */
export function shuffle<T>(v: T[], seed = 1): T[] {
  const r = mulberry32(seed), a = [...v];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function distribution<T>(items: T[], key: (i: T) => string): Record<string, number> {
  const d: Record<string, number> = {};
  for (const i of items) { const k = key(i); d[k] = (d[k] ?? 0) + 1; }
  return d;
}

/** Caps each class at `cap` examples, drawing which ones stay (reproducible). Classes smaller than the cap are kept whole. */
export function capPerClass<T>(items: T[], key: (i: T) => string, cap: number, seed = 1): T[] {
  const groups = new Map<string, T[]>();
  for (const i of items) { const k = key(i); groups.set(k, [...(groups.get(k) ?? []), i]); }
  return [...groups.values()].flatMap(g => (g.length <= cap ? g : shuffle(g, seed).slice(0, cap)));
}
