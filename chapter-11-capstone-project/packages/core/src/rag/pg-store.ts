// packages/core/src/rag/pg-store.ts  (sketch)
import pg from 'pg';
import type { Hit, VectorStore, DocumentRecord, StoredChunk } from './types.js';

const vectorLiteral = (v: number[]) => `[${v.join(',')}]`;

export class PgStore implements VectorStore {
  constructor(private pool: pg.Pool) {}

  private async withTenant<T>(tenantId: string, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
    const c = await this.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
      const r = await fn(c);
      await c.query('COMMIT');
      return r;
    } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
  }

  search(tenantId: string, query: number[], k: number): Promise<Hit[]> {
    return this.withTenant(tenantId, async c => {
      const r = await c.query(
        `SELECT c.id, c.document_id, d.title, c.position, c.text, 1 - (c.embedding <=> $1::vector) AS score
           FROM chunks c JOIN documents d ON d.id = c.document_id
          ORDER BY c.embedding <=> $1::vector LIMIT $2`,
        [vectorLiteral(query), k]);
      return r.rows.map(x => ({ id: x.id, documentId: x.document_id, title: x.title, position: x.position, text: x.text, score: Number(x.score) }));
    });
  }
  // documentByHash, insertDocument (INSERT into documents and chunks), removeDocument (DELETE ... CASCADE)
  // and listDocuments follow the same pattern: an exercise for Unit 3.
  documentByHash(): Promise<DocumentRecord | undefined> { throw new Error('to be implemented'); }
  insertDocument(_d: DocumentRecord, _c: StoredChunk[]): Promise<void> { throw new Error('to be implemented'); }
  removeDocument(): Promise<number> { throw new Error('to be implemented'); }
  listDocuments(): Promise<DocumentRecord[]> { throw new Error('to be implemented'); }
}
