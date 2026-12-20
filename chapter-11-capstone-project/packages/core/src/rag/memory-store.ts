// packages/core/src/rag/memory-store.ts
import type { Hit, VectorStore, DocumentRecord, StoredChunk } from './types.js';
import { dot } from './fakes.js';

/** Assumes normalized vectors: cosine similarity is the dot product. */
export class MemoryStore implements VectorStore {
  protected docs = new Map<string, DocumentRecord>();     // protected: FileStore (a subclass) needs to write/read
  protected chunks: StoredChunk[] = [];

  async documentByHash(tenantId: string, hash: string) {
    return [...this.docs.values()].find(d => d.tenantId === tenantId && d.hash === hash);
  }
  async insertDocument(doc: DocumentRecord, cs: StoredChunk[]) {
    if (cs.some(c => c.tenantId !== doc.tenantId)) throw new Error('Chunk from another tenant');
    this.docs.set(doc.id, doc);
    this.chunks.push(...cs);
  }
  async search(tenantId: string, query: number[], k: number): Promise<Hit[]> {
    return this.chunks
      .filter(c => c.tenantId === tenantId)
      .map(c => ({ id: c.id, documentId: c.documentId, title: c.title, position: c.position, text: c.text, score: dot(query, c.embedding) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
  }
  async removeDocument(tenantId: string, documentId: string) {
    const d = this.docs.get(documentId);
    if (!d || d.tenantId !== tenantId) return 0;
    this.docs.delete(documentId);
    const before = this.chunks.length;
    this.chunks = this.chunks.filter(c => c.documentId !== documentId);
    return before - this.chunks.length;
  }
  async listDocuments(tenantId: string) {
    return [...this.docs.values()].filter(d => d.tenantId === tenantId);
  }
}
