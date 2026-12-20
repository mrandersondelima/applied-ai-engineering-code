// test/hitl.test.ts — human in the loop: chained audit, confidence and review queue (chapter 8).
// Run: node --import tsx --test test/hitl.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalJson, maskPII, AuditTrail } from '../src/hitl/audit.js';
import { decideByConfidence, conservativeConfidence, consistency, calibration, chooseThreshold } from '../src/hitl/confidence.js';
import { priority, sortQueue } from '../src/hitl/review-queue.js';

test('canonical JSON ignores key order and undefined values', () => {
  assert.equal(canonicalJson({ b: 1, a: [2, { d: undefined, c: 3 }] }), '{"a":[2,{"c":3}],"b":1}');
  assert.equal(canonicalJson({ x: 1, y: 2 }), canonicalJson({ y: 2, x: 1 }));
});

test('SSN and email masking in nested data', () => {
  const r = maskPII({ t: 'SSN 123-45-6789 and a.b@shop.example.com', n: { ssn: '123-45-6789' }, num: 7 });
  assert.deepEqual(r, { t: 'SSN [SSN] and [EMAIL]', n: { ssn: '[SSN]' }, num: 7 });
});

test('chained audit trail detects tampering and removal', () => {
  const fresh = () => { const t = new AuditTrail({ now: () => new Date('2027-01-01T10:00:00Z') });
    t.log('proposal', 'ana', { ssn: '123-45-6789', amount: 10 }, 'T1'); t.log('approval', 'bia', { ok: true }, 'T1'); t.log('execution', 'system', { ok: true }, 'T2'); return t; };
  const t = fresh();
  assert.deepEqual(t.verify(), { intact: true });
  assert.equal(t.all[0].data.ssn, '[SSN]'); assert.equal(t.all[0].prevHash, 'GENESIS'); assert.equal(t.all[1].prevHash, t.all[0].hash);
  assert.equal(t.query({ taskId: 'T1' }).length, 2); assert.equal(t.query({ actor: 'system' }).length, 1);
  const tampered = fresh(); (tampered.all[1].data as any).ok = false;
  assert.deepEqual(tampered.verify(), { intact: false, firstInvalid: 2 });
  const removed = fresh(); (removed.all as any[]).splice(1, 1);
  assert.deepEqual(removed.verify(), { intact: false, firstInvalid: 3 });
  const truncated = fresh(); (truncated.all as any[]).pop();
  assert.deepEqual(truncated.verify(), { intact: true });                       // a cut at the end is only detected by anchoring the last hash (as the code comment warns)
});

test('confidence bands, consistency and calibration', () => {
  const f = { auto: 0.9, review: 0.6 };
  assert.deepEqual([0.95, 0.9, 0.7, 0.6, 0.59].map(c => decideByConfidence(c, f)), ['automatic', 'automatic', 'review', 'review', 'escalate']);
  assert.throws(() => decideByConfidence(0.5, { auto: 0.5, review: 0.9 }), /band/);
  assert.equal(conservativeConfidence([0.9, 0.6, 0.8]), 0.6); assert.equal(conservativeConfidence([]), 0);
  assert.deepEqual(consistency(['Yes', 'yes ', 'no']), { answer: 'yes', agreement: 2 / 3 });
  assert.deepEqual(consistency([]), { answer: null, agreement: 0 });
  const c = calibration([{ confidence: 0.9, correct: true }, { confidence: 0.95, correct: false }, { confidence: 0.1, correct: true }, { confidence: 1, correct: true }]);
  assert.equal(c[4].n, 3); assert.equal(c[4].accuracy, 2 / 3); assert.equal(c[0].accuracy, 1); assert.equal(c[2].accuracy, null);
});

test('choosing the threshold that minimizes total cost', () => {
  const a = [[0.99, true], [0.97, true], [0.9, false], [0.85, true], [0.6, false], [0.55, true]].map(([confidence, correct]) => ({ confidence, correct })) as { confidence: number; correct: boolean }[];
  const { best, table } = chooseThreshold(a, 100, 5);
  assert.equal(best.threshold, 0.95); assert.equal(best.totalCost, 20); assert.equal(best.errors, 0); assert.equal(best.reviewed, 4);
  assert.deepEqual(table.map(t => t.totalCost), [200, 205, 110, 110, 110, 115, 20, 25]);
});

test('review queue: dual approval weighs more and aging raises the priority', () => {
  const h = 3_600_000;
  assert.equal(priority({ required: 2, createdAt: 0 } as any, 4 * h), 50);
  assert.equal(priority({ required: 1, createdAt: 0 } as any, 0), 10);
  const queue = sortQueue([{ id: 'new', required: 1, createdAt: 10 * h }, { id: 'old', required: 1, createdAt: 0 }, { id: 'dual', required: 2, createdAt: 10 * h }] as any, 10 * h);
  assert.deepEqual(queue.map((p: any) => p.id), ['old', 'dual', 'new']);
});
