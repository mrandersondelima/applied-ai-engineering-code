// packages/core/src/rag/types.ts
export interface Embedder { readonly dimension: number; embed(texts: string[]): Promise<number[][]> }

export interface Usage { inputTokens: number; outputTokens: number }
export interface LanguageModel { generate(prompt: { system: string; user: string }): Promise<{ text: string; usage: Usage }> }

export interface DocumentRecord { id: string; tenantId: string; title: string; hash: string }
export interface StoredChunk { id: string; tenantId: string; documentId: string; title: string; position: number; text: string; embedding: number[] }
export interface Hit { id: string; documentId: string; title: string; position: number; text: string; score: number }

export interface VectorStore {
  documentByHash(tenantId: string, hash: string): Promise<DocumentRecord | undefined>;
  insertDocument(doc: DocumentRecord, chunks: StoredChunk[]): Promise<void>;
  search(tenantId: string, query: number[], k: number): Promise<Hit[]>;
  removeDocument(tenantId: string, documentId: string): Promise<number>; // returns the chunks removed
  listDocuments(tenantId: string): Promise<DocumentRecord[]>;
}
