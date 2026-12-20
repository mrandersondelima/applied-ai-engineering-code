// packages/api/test/api.test.ts (excerpt)
import { describe, it, expect } from 'vitest';
import { createApp } from '../src/app.js';
import { MemoryApiKeys, RateLimiter, MemoryUsage } from '../src/security.js';
import { MemoryStore, FakeEmbedding, FakeModel } from '@livebase/core';

function assemble(opts: { capacity?: number; limit?: number } = {}) {
  const keys = new MemoryApiKeys();
  keys.register('lb_keyA', 'A'); keys.register('lb_keyB', 'B');
  const app = createApp({
    store: new MemoryStore(), embedder: new FakeEmbedding(),
    model: new FakeModel(() => 'Two days [1].'),
    prices: { inputPerMillion: 0.5, outputPerMillion: 2 },
    keys, limiter: new RateLimiter(opts.capacity ?? 100, 100), usage: new MemoryUsage(), monthlyQuestionLimit: opts.limit ?? 1000
  });
  return app;
}

describe('API', () => {
  it('refuses without a key (401) and with an invalid key (401)', async () => {
    const app = assemble();
    expect((await app.inject({ method: 'GET', url: '/v1/documents' })).statusCode).toBe(401);
    expect((await app.inject({ method: 'GET', url: '/v1/documents', headers: { 'x-api-key': 'x' } })).statusCode).toBe(401);
  });

  it('creates a document (201) and detects a duplicate (200)', async () => {
    const app = assemble();
    const h = { 'x-api-key': 'lb_keyA' };
    const payload = { title: 'Manual', text: 'Vacation is thirty days per year.' };
    expect((await app.inject({ method: 'POST', url: '/v1/documents', headers: h, payload })).statusCode).toBe(201);
    expect((await app.inject({ method: 'POST', url: '/v1/documents', headers: h, payload })).statusCode).toBe(200);
  });

  it('isolates tenants: B neither sees nor deletes the document of A', async () => {
    const app = assemble();
    const created = await app.inject({ method: 'POST', url: '/v1/documents', headers: { 'x-api-key': 'lb_keyA' }, payload: { title: 'M', text: 'text about vacation' } });
    const id = created.json().id;
    const list = await app.inject({ method: 'GET', url: '/v1/documents', headers: { 'x-api-key': 'lb_keyB' } });
    expect(list.json().documents).toHaveLength(0);
    expect((await app.inject({ method: 'DELETE', url: `/v1/documents/${id}`, headers: { 'x-api-key': 'lb_keyB' } })).statusCode).toBe(404);
  });
});
