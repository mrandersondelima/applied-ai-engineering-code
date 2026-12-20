// src/embeddings.ts
export interface Embedder { embed(texts: string[]): Promise<number[][]>; }

export function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] ** 2; nb += b[i] ** 2; }
  return na && nb ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
}

// FAKE embedder for study and tests: word counts in a 64-slot space (hash).
// It does NOT capture meaning, only shared words; in production use a real embeddings model.
export class LexicalEmbedder implements Embedder {
  async embed(texts: string[]) {
    return texts.map(t => {
      const v = new Array(64).fill(0);
      for (const w of t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\W+/).filter(w => w.length > 2)) {
        let h = 0; for (const ch of w) h = (h * 31 + ch.charCodeAt(0)) % 64;
        v[h] += 1;
      }
      return v;
    });
  }
}
