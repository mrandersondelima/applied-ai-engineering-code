// packages/core/src/rag/ingestion.ts
import { createHash, randomUUID } from 'node:crypto';
import { splitByParagraphs, withContext, type ChunkOptions } from './chunking.js';
import type { VectorStore, Embedder, StoredChunk } from './types.js';

export interface IngestionResult { documentId: string; chunks: number; duplicate: boolean }

export async function ingest(
  deps: { store: VectorStore; embedder: Embedder; chunk?: ChunkOptions; batch?: number },
  input: { tenantId: string; title: string; text: string }
): Promise<IngestionResult> {
  const { store, embedder } = deps;
  const chunk = deps.chunk ?? { size: 1500, overlap: 200 };
  const batch = deps.batch ?? 64;
  const text = input.text.replace(/\r\n/g, '\n').trim();
  if (text.length === 0) throw new Error('Empty document');

  const hash = createHash('sha256').update(text).digest('hex');
  const existing = await store.documentByHash(input.tenantId, hash);
  if (existing) return { documentId: existing.id, chunks: 0, duplicate: true };

  const pieces = splitByParagraphs(text, chunk).map(p => withContext(input.title, p));
  const vectors: number[][] = [];
  for (let i = 0; i < pieces.length; i += batch) {
    vectors.push(...await embedder.embed(pieces.slice(i, i + batch)));
  }
  const documentId = randomUUID();
  const chunks: StoredChunk[] = pieces.map((text, position) => ({
    id: randomUUID(), tenantId: input.tenantId, documentId, title: input.title, position, text, embedding: vectors[position]!
  }));
  await store.insertDocument({ id: documentId, tenantId: input.tenantId, title: input.title, hash }, chunks);
  return { documentId, chunks: chunks.length, duplicate: false };
}
