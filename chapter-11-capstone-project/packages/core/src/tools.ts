// packages/core/src/tools.ts
import { z } from 'zod';
import { ingest, answer, type VectorStore, type Embedder, type LanguageModel, type Prices } from './rag/index.js';

export interface ToolDeps { store: VectorStore; embedder: Embedder; model: LanguageModel; prices: Prices }

export interface ToolDef<E extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  input: E;
  readOnly: boolean;
  execute(tenantId: string, args: z.infer<E>): Promise<unknown>;
}

export function liveBaseTools(deps: ToolDeps): ToolDef[] {
  const search: ToolDef = {
    name: 'search_documents',
    description: "Searches for relevant chunks in the company's knowledge base. Use before answering questions about policies, products, or procedures.",
    input: z.object({ query: z.string().min(3).max(500), k: z.number().int().min(1).max(10).default(4) }),
    readOnly: true,
    async execute(tenantId, { query, k }) {
      const [v] = await deps.embedder.embed([query]);
      const hits = await deps.store.search(tenantId, v!, k);
      return hits.map(a => ({ title: a.title, chunk: a.text, similarity: Number(a.score.toFixed(3)) }));
    }
  };
  const ask: ToolDef = {
    name: 'ask',
    description: "Answers a question using ONLY the company's documents, with citations. If there is no evidence, it says it does not know.",
    input: z.object({ question: z.string().min(3).max(2000) }),
    readOnly: true,
    async execute(tenantId, { question }) {
      const r = await answer({ ...deps }, tenantId, question, { k: 5 });
      return { answer: r.text, abstained: r.abstained, citations: r.citations, costUsd: r.costUsd };
    }
  };
  const list: ToolDef = {
    name: 'list_documents',
    description: "Lists the company's indexed documents (identifier and title).",
    input: z.object({}),
    readOnly: true,
    async execute(tenantId) { return deps.store.listDocuments(tenantId); }
  };
  const add: ToolDef = {
    name: 'add_document',
    description: 'Indexes a new text document. An action that changes data: use it only when the user explicitly asks.',
    input: z.object({ title: z.string().min(1).max(200), text: z.string().min(1).max(200_000) }),
    readOnly: false,
    async execute(tenantId, args) {
      const { title, text } = args as { title: string; text: string };
      const r = await ingest({ store: deps.store, embedder: deps.embedder }, { tenantId, title, text });
      return { id: r.documentId, chunks: r.chunks, duplicate: r.duplicate };
    }
  };
  return [search, ask, list, add];
}
