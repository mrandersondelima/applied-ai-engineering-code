// src/cosine.ts
export function cosine(a: number[], b: number[]): number {
  if (a.length !== b.length) throw new Error('different dimensions');
  let p = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    p += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  if (na === 0 || nb === 0) return 0; // null vector: no defined direction
  return p / Math.sqrt(na * nb);
}

export function topK(query: number[], docs: { id: string; vector: number[] }[], k: number) {
  if (!Number.isInteger(k) || k < 1) throw new Error('invalid k');
  return docs
    .map(d => ({ id: d.id, score: cosine(query, d.vector) }))
    .sort((x, y) => y.score - x.score || x.id.localeCompare(y.id)) // stable tie-break by id
    .slice(0, k);
}
