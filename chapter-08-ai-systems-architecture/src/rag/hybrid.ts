// src/rag/hybrid.ts
import { tokenize } from './embeddings.js';
import type { Chunk } from './chunks.js';
import type { Filter, VectorIndex, Result } from './basic.js';

export class Bm25Index {
  private docs: { chunk: Chunk; tf: Map<string, number>; len: number }[] = []; private df = new Map<string, number>(); private totalLen = 0;
  constructor(private k1 = 1.5, private b = 0.75) {}
  add(chunks: Chunk[]) {
    for (const c of chunks) {
      const ts = tokenize(c.text), tf = new Map<string, number>();
      for (const t of ts) tf.set(t, (tf.get(t) ?? 0) + 1);
      for (const t of tf.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1);
      this.docs.push({ chunk: c, tf, len: ts.length }); this.totalLen += ts.length;
    }
  }
  search(query: string, k = 4, filter?: Filter): Result[] {
    const N = this.docs.length, avg = this.totalLen / (N || 1), terms = [...new Set(tokenize(query))];
    return this.docs.filter(d => !filter || filter(d.chunk)).map(d => {
      let s = 0;
      for (const t of terms) {
        const f = d.tf.get(t) ?? 0; if (!f) continue;
        const n = this.df.get(t) ?? 0, idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
        s += idf * (f * (this.k1 + 1)) / (f + this.k1 * (1 - this.b + this.b * d.len / avg));
      }
      return { chunk: d.chunk, score: s };
    }).filter(r => r.score > 0).sort((a, b) => b.score - a.score).slice(0, k);
  }
}

export function rrf(lists: Result[][], k = 4, c = 60): Result[] {
  const acc = new Map<string, { chunk: Chunk; s: number }>();
  for (const list of lists) list.forEach((r, i) => {
    const e = acc.get(r.chunk.id) ?? { chunk: r.chunk, s: 0 };
    e.s += 1 / (c + i + 1); acc.set(r.chunk.id, e);                                   // i+1 = position (1st, 2nd, ...)
  });
  return [...acc.values()].sort((a, b) => b.s - a.s).slice(0, k).map(e => ({ chunk: e.chunk, score: e.s }));
}

export async function hybridSearch(vec: VectorIndex, bm: Bm25Index, query: string, k = 4, filter?: Filter) {
  const n = k * 3;                                                                      // fetches more candidates on each side and fuses
  const [a, b] = await Promise.all([vec.search(query, n, filter), Promise.resolve(bm.search(query, n, filter))]);
  return rrf([a, b], k);
}
