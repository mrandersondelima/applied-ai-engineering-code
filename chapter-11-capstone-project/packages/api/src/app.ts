// packages/api/src/app.ts
import Fastify from 'fastify';
import { z } from 'zod';
import { ingest, answer, type VectorStore, type Embedder, type LanguageModel, type Prices } from '@livebase/core';
import type { ApiKeys, RateLimiter, MemoryUsage } from './security.js';

export interface ApiDeps {
  store: VectorStore; embedder: Embedder; model: LanguageModel; prices: Prices;
  keys: ApiKeys; limiter: RateLimiter; usage: MemoryUsage; monthlyQuestionLimit: number;
}

declare module 'fastify' { interface FastifyRequest { tenantId?: string } }

const NewDocument = z.object({ title: z.string().trim().min(1).max(200), text: z.string().min(1).max(2_000_000) });
const Question = z.object({ question: z.string().trim().min(3).max(2000), k: z.number().int().min(1).max(20).default(5) });
const DocumentId = z.object({ id: z.string().uuid() });

export function createApp(deps: ApiDeps) {
  const app = Fastify({ logger: false, bodyLimit: 3 * 1024 * 1024 });

  app.setErrorHandler((error, _req, reply) => {
    if (error instanceof z.ZodError) {
      return reply.status(400).send({
        type: 'validation', title: 'Invalid request',
        details: error.issues.map(i => ({ field: i.path.join('.'), message: i.message }))
      });
    }
    const status = (error as { statusCode?: number }).statusCode ?? 500;
    if (status >= 500) return reply.status(500).send({ type: 'internal_error', title: 'Internal error' }); // no details
    return reply.status(status).send({ type: 'error', title: (error as Error).message });
  });

  app.get('/healthz', async () => ({ ok: true }));

  app.addHook('preHandler', async (req, reply) => {
    if (req.url === '/healthz') return;
    const key = req.headers['x-api-key'];
    if (typeof key !== 'string' || key.length === 0) {
      return reply.status(401).send({ type: 'not_authenticated', title: 'API key missing' });
    }
    const r = await deps.keys.resolve(key);
    if (!r) return reply.status(401).send({ type: 'not_authenticated', title: 'Invalid API key' });
    const rate = deps.limiter.attempt(r.tenantId);
    if (!rate.allowed) {
      return reply.header('retry-after', String(rate.retryInSec)).status(429)
        .send({ type: 'rate_limit', title: 'Too many requests', retryInSec: rate.retryInSec });
    }
    req.tenantId = r.tenantId; // the identity comes from the credential, never from the body
  });

  app.post('/v1/documents', async (req, reply) => {
    const body = NewDocument.parse(req.body);
    const r = await ingest({ store: deps.store, embedder: deps.embedder }, { tenantId: req.tenantId!, ...body });
    return reply.status(r.duplicate ? 200 : 201).send({ id: r.documentId, chunks: r.chunks, duplicate: r.duplicate });
  });

  app.get('/v1/documents', async req => {
    const docs = await deps.store.listDocuments(req.tenantId!);
    return { documents: docs.map(d => ({ id: d.id, title: d.title })) };
  });

  app.delete('/v1/documents/:id', async (req, reply) => {
    const { id } = DocumentId.parse(req.params);
    const removed = await deps.store.removeDocument(req.tenantId!, id);
    return removed === 0 ? reply.status(404).send({ type: 'not_found', title: 'Document not found' }) : reply.status(204).send();
  });

  app.post('/v1/ask', async (req, reply) => {
    const { question, k } = Question.parse(req.body);
    const tenantId = req.tenantId!;
    if (deps.usage.summary(tenantId).questions >= deps.monthlyQuestionLimit) {
      return reply.status(429).send({ type: 'plan_limit', title: 'Monthly question limit reached' });
    }
    const r = await answer({ store: deps.store, embedder: deps.embedder, model: deps.model, prices: deps.prices }, tenantId, question, { k });
    deps.usage.record(tenantId, r.costUsd);
    return { answer: r.text, abstained: r.abstained, citations: r.citations, usage: r.usage, costUsd: r.costUsd };
  });

  app.get('/v1/usage', async req => deps.usage.summary(req.tenantId!));

  return app;
}
