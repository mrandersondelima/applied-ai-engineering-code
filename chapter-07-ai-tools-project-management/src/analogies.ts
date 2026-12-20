// src/analogies.ts: similar past items, with ACTUAL times
export interface Past { id: string; title: string; points: number; cycleDays: number; embedding: number[] }
const cos = (a: number[], b: number[]) => { let s = 0, na = 0, nb = 0; for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; na += a[i] ** 2; nb += b[i] ** 2; } return s / (Math.sqrt(na * nb) || 1); };

export function analogies(newEmbedding: number[], past: Past[], k = 5) {
  const neighbors = past.map(p => ({ ...p, similarity: +cos(newEmbedding, p.embedding).toFixed(3) })).sort((a, b) => b.similarity - a.similarity).slice(0, k);
  const cycles = neighbors.map(v => v.cycleDays).sort((a, b) => a - b);
  return { neighbors: neighbors.map(({ embedding, ...r }) => r), medianCycle: cycles[Math.floor(cycles.length / 2)], range: [cycles[0], cycles.at(-1)] };
}
