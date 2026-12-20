// test/core.test.ts — tests of the deterministic logic of chapter 8 (no LLM, no network).
// Run: node --import tsx --test test/core.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withTimeout, withRetry, CircuitBreaker, inBatches } from '../src/kit/resilience.js';
import { cosine, normalize, tokenize, fakeEmbedder } from '../src/rag/embeddings.js';
import { Bm25Index, rrf } from '../src/rag/hybrid.js';
import { recallAtK, reciprocalRank, evaluateRetrieval } from '../src/rag/evaluation.js';
import { monthlyCost, breakEven } from '../src/patterns/decision.js';
import { budgetConsumption, burnRate, shouldAlert } from '../src/platform/slo.js';

test('timeout cancels and propagates the signal', async () => {
  assert.equal(await withTimeout(async () => 'ok', 50), 'ok');
  let signal: AbortSignal | undefined;
  await assert.rejects(withTimeout(async s => { signal = s; await new Promise(r => setTimeout(r, 200)); return 1; }, 20), /timeout/);
  assert.equal(signal?.aborted, true);
});

test('retry with exponential backoff and deterministic jitter', async () => {
  const waits: number[] = []; let n = 0;
  const r = await withRetry(async () => { if (++n < 3) throw new Error('failed'); return 'ok'; }, { baseMs: 100, random: () => 0, sleep: async ms => { waits.push(ms); } });
  assert.equal(r, 'ok'); assert.deepEqual(waits, [50, 100]);
  let m = 0; await assert.rejects(withRetry(async () => { m++; throw new Error('fatal'); }, { shouldRetry: () => false }), /fatal/); assert.equal(m, 1);
  let k = 0; await assert.rejects(withRetry(async () => { k++; throw new Error('always'); }, { attempts: 4, sleep: async () => {} }), /always/); assert.equal(k, 4);
});

test('circuit breaker: closed → open → half-open → closed', async () => {
  let t = 0; const d = new CircuitBreaker(2, 1000, () => t);
  const fail = () => d.call(async () => { throw new Error('x'); });
  await assert.rejects(fail(), /x/); assert.equal(d.status, 'closed');
  await assert.rejects(fail(), /x/); assert.equal(d.status, 'open');
  await assert.rejects(d.call(async () => 'ok'), /circuit breaker open/);
  t = 1500; assert.equal(await d.call(async () => 'ok'), 'ok'); assert.equal(d.status, 'closed');
  await assert.rejects(fail(), /x/); await assert.rejects(fail(), /x/); t = 3000;
  await assert.rejects(fail(), /x/); assert.equal(d.status, 'open');            // a failure in half-open reopens immediately
});

test('inBatches respects concurrency and preserves order', async () => {
  let active = 0, peak = 0;
  const r = await inBatches([5, 1, 4, 2, 3], 2, async x => { active++; peak = Math.max(peak, active); await new Promise(r => setTimeout(r, x * 3)); active--; return x * 10; });
  assert.deepEqual(r, [50, 10, 40, 20, 30]); assert.equal(peak, 2);
});

test('vectors and test embedder', async () => {
  assert.equal(cosine([1, 0], [0, 1]), 0); assert.ok(Math.abs(cosine([1, 2], [2, 4]) - 1) < 1e-12); assert.equal(cosine([0, 0], [1, 1]), 0);
  assert.deepEqual(normalize([3, 4]), [0.6, 0.8]);
  assert.deepEqual(tokenize('Hello, World! A 2 café'), ['hello', 'world', 'cafe']);
  const e = fakeEmbedder(64); const [a, b, c] = await e.embed(['credit card', 'credit card', 'instant wallet']);
  assert.deepEqual(a, b); assert.ok(cosine(a, b) > 0.999 && cosine(a, c) < 0.5);
  assert.ok(Math.abs(Math.hypot(...a) - 1) < 1e-9);
});

test('BM25 and rank fusion (RRF)', () => {
  const ch = (id: string, text: string) => ({ id, docId: id, text, order: 0, meta: {} }) as any;
  const bm = new Bm25Index(); bm.add([ch('d1', 'invoice credit card'), ch('d2', 'instant wallet payment'), ch('d3', 'debit card balance')]);
  assert.deepEqual(bm.search('card').map(r => r.chunk.id).sort(), ['d1', 'd3']);
  assert.deepEqual(bm.search('wallet').map(r => r.chunk.id), ['d2']);
  assert.deepEqual(bm.search('nonexistent'), []);
  assert.deepEqual(bm.search('card', 4, c => c.id === 'd3').map(r => r.chunk.id), ['d3']);
  const R = (id: string) => ({ chunk: { id } as any, score: 0 });
  const f = rrf([[R('A'), R('B')], [R('B'), R('C')]], 3);
  assert.deepEqual(f.map(x => x.chunk.id), ['B', 'A', 'C']);
  assert.ok(Math.abs(f[0].score - (1 / 62 + 1 / 61)) < 1e-12);
});

test('retrieval metrics: recall@k, MRR', async () => {
  assert.equal(recallAtK(['a', 'b', 'c'], ['a', 'c'], 2), 0.5);
  assert.equal(recallAtK([], [], 3), 0);
  assert.equal(reciprocalRank(['x', 'a'], ['a']), 0.5); assert.equal(reciprocalRank(['x'], ['a']), 0);
  const r = await evaluateRetrieval([{ question: 'p1', relevant: ['a'] }, { question: 'p2', relevant: ['z'] }], async q => q === 'p1' ? ['a', 'b'] : ['b', 'c'], 2);
  assert.deepEqual(r, { recallAtK: 0.5, mrr: 0.5, failures: ['p2'] });
});

test('monthly cost and break-even between alternatives', () => {
  const a = { name: 'large', costPerRequestUSD: 0.01, monthlyFixedCostUSD: 2000, errorRate: 0.02, costPerErrorUSD: 1, p95LatencyMs: 900 };
  const b = { name: 'small', costPerRequestUSD: 0.002, monthlyFixedCostUSD: 300, errorRate: 0.08, costPerErrorUSD: 1, p95LatencyMs: 300 };
  assert.deepEqual(monthlyCost({ ...a, costPerRequestUSD: 0.01, monthlyFixedCostUSD: 500, errorRate: 0.05, costPerErrorUSD: 2 }, 10000), { operation: 100, fixed: 500, errors: 1000, total: 1600 });
  const n = breakEven(a, b)!; assert.equal(n, 32693);
  assert.ok(monthlyCost(a, n).total < monthlyCost(b, n).total && monthlyCost(a, n - 1).total >= monthlyCost(b, n - 1).total);
  assert.equal(breakEven(a, { ...a }), null);
  assert.equal(breakEven(b, a), null);                                        // the one with the lower variable cost and lower fixed cost is never overtaken
});

test('SLO: error budget and burn rate', () => {
  assert.ok(Math.abs(budgetConsumption({ total: 1000, bad: 5 }, 0.99) - 0.5) < 1e-9);
  assert.equal(budgetConsumption({ total: 0, bad: 0 }, 0.99), 0);
  assert.throws(() => budgetConsumption({ total: 1, bad: 0 }, 1), /SLO/);
  assert.ok(Math.abs(burnRate({ total: 100, bad: 2 }, 0.99) - 2) < 1e-9);
  assert.equal(shouldAlert({ total: 100, bad: 3 }, { total: 1000, bad: 30 }, 0.99, 2), true);
  assert.equal(shouldAlert({ total: 100, bad: 3 }, { total: 1000, bad: 10 }, 0.99, 2), false);
});
