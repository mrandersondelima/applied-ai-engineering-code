// test/problems.test.ts — runs the "by hand tests" of section 12.5.3.
// Run: node --import tsx --test test/problems.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cosine, topK } from '../src/cosine.js';
import { withRetries } from '../src/retries.js';
import { extractJson } from '../src/json.js';

test('A: cosine and top-k (values from the book)', () => {
  const docs = [{ id: 'd1', vector: [1, 0] }, { id: 'd2', vector: [1, 1] }, { id: 'd3', vector: [0, 1] }];
  assert.equal(cosine([1, 0], [1, 0]), 1);
  assert.ok(Math.abs(cosine([1, 0], [1, 1]) - Math.SQRT1_2) < 1e-12);
  assert.deepEqual(topK([1, 0], docs, 2).map(r => r.id), ['d1', 'd2']);
  assert.equal(topK([1, 0], docs, 10).length, 3);
  assert.deepEqual(topK([1, 0], [...docs, { id: 'd0', vector: [0, 0] }], 4).map(r => r.id), ['d1', 'd2', 'd0', 'd3']);   // tie at 0 → tie-break by id
  assert.equal(cosine([0, 0], [1, 1]), 0);
  assert.throws(() => cosine([1], [1, 2]), /different dimensions/); assert.throws(() => topK([1], [], 0), /invalid k/);
});

test('B: retries with exponential backoff', async () => {
  const waits: number[] = []; const sleep = async (ms: number) => { waits.push(ms); };
  let n = 0;
  assert.equal(await withRetries(async () => { if (++n < 4) throw new Error('x'); return 'ok'; }, { max: 4, baseMs: 100, sleep }), 'ok');
  assert.deepEqual(waits, [100, 200, 400]);
  waits.length = 0; n = 0;
  await assert.rejects(withRetries(async () => { n++; throw new Error(`failure ${n}`); }, { max: 4, baseMs: 100, sleep }), /failure 4/);
  assert.equal(n, 4); assert.deepEqual(waits, [100, 200, 400]);
  waits.length = 0; n = 0;
  await assert.rejects(withRetries(async () => { n++; throw new Error('fatal'); }, { sleep, isTransient: () => false }), /fatal/);
  assert.equal(n, 1); assert.deepEqual(waits, []);
});

test('C: extract JSON, including the known limitation', () => {
  assert.deepEqual(extractJson('Here: {"a":[1,2]} end'), { a: [1, 2] });
  assert.throws(() => extractJson('no json'), /no JSON/);
  assert.throws(() => extractJson('{"a":'), /incomplete JSON/);
  assert.throws(() => extractJson('x [1,2] y [3] z'), SyntaxError);          // limitation described in the book
});
