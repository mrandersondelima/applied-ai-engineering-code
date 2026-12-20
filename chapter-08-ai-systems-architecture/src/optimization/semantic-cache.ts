// src/optimization/semantic-cache.ts
import { cosine, type Embedder } from '../rag/embeddings.js';

/** Identifiers that must be equal for a hit to count (long numbers, codes like O-1001). */
export const identifiers = (t: string) => (t.match(/\b[A-Za-z]{1,3}-\d{3,}\b|\b\d{4,}\b/g) ?? []).map(x => x.toUpperCase()).sort().join('|');

interface Entry { question: string; scope: string; kbVersion: string; ids: string; vector: number[]; answer: string; createdAt: number; hits: number }

export class SemanticCache {
  private items: Entry[] = []; hits = 0; misses = 0;
  constructor(private emb: Embedder, private o: { threshold?: number; ttlMs?: number; max?: number; now?: () => number } = {}) {}
  private now() { return (this.o.now ?? Date.now)(); }

  async lookup(question: string, scope: string, kbVersion: string): Promise<{ answer: string; similarity: number } | null> {
    const [q] = await this.emb.embed([question]); const ids = identifiers(question), t = this.now(), ttl = this.o.ttlMs ?? 3_600_000, threshold = this.o.threshold ?? 0.92;
    let best: { e: Entry; s: number } | null = null;
    for (const e of this.items) {
      if (e.scope !== scope || e.kbVersion !== kbVersion || e.ids !== ids || t - e.createdAt > ttl) continue;      // scope, version, identifiers, and validity
      const s = cosine(q, e.vector); if (!best || s > best.s) best = { e, s };
    }
    if (best && best.s >= threshold) { best.e.hits++; this.hits++; return { answer: best.e.answer, similarity: best.s }; }
    this.misses++; return null;
  }

  async store(question: string, scope: string, kbVersion: string, answer: string) {
    const [vector] = await this.emb.embed([question]);
    this.items.push({ question, scope, kbVersion, ids: identifiers(question), vector, answer, createdAt: this.now(), hits: 0 });
    const max = this.o.max ?? 1000;
    if (this.items.length > max) { this.items.sort((a, b) => b.createdAt - a.createdAt); this.items.splice(max); }   // keeps the most recent
  }
  clear(scope?: string) { this.items = scope ? this.items.filter(e => e.scope !== scope) : []; }
  get hitRate() { const n = this.hits + this.misses; return n ? this.hits / n : 0; }
}

export async function withSemanticCache(cache: SemanticCache, ctx: { scope: string; kbVersion: string; cacheable: boolean }, question: string, produce: () => Promise<string>) {
  if (!ctx.cacheable) return { answer: await produce(), origin: 'model' as const };
  const h = await cache.lookup(question, ctx.scope, ctx.kbVersion);
  if (h) return { answer: h.answer, origin: 'cache' as const, similarity: h.similarity };
  const answer = await produce(); await cache.store(question, ctx.scope, ctx.kbVersion, answer);
  return { answer, origin: 'model' as const };
}
