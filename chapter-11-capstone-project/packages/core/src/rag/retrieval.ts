// packages/core/src/rag/retrieval.ts
import type { Hit, VectorStore, Embedder } from './types.js';
import { words } from './fakes.js';

export interface SearchOptions { k?: number; minScore?: number; alpha?: number; candidates?: number }

export function lexicalScore(question: string, chunk: string): number {
  const q = new Set(words(question));
  if (q.size === 0) return 0;
  const t = new Set(words(chunk));
  let found = 0;
  for (const w of q) if (t.has(w)) found++;
  return found / q.size;
}

export async function retrieve(
  deps: { store: VectorStore; embedder: Embedder },
  tenantId: string, question: string, op: SearchOptions = {}
): Promise<Hit[]> {
  const k = op.k ?? 5, alpha = op.alpha ?? 0.7, candidates = op.candidates ?? k * 4, minimum = op.minScore ?? 0.2;
  if (alpha < 0 || alpha > 1) throw new Error('alpha must be in [0, 1]');
  const [vector] = await deps.embedder.embed([question]);
  const hits = await deps.store.search(tenantId, vector!, candidates);
  return hits
    .map(a => ({ ...a, score: alpha * a.score + (1 - alpha) * lexicalScore(question, a.text) }))
    .filter(a => a.score >= minimum)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
