// test/logic.test.ts — tests of the deterministic logic of chapter 7 (no LLM, no network).
// Run: node --import tsx --test test/logic.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { rice, wsjf, sortBy, validateRICE } from '../src/prioritization.js';
import { criticalPath, topologicalOrder } from '../src/schedule.js';
import { sprintCapacity, expectedVelocity } from '../src/capacity.js';
import { score, level, emv, matrix, overdueRisks, type RiskT } from '../src/risks.js';
import { krProgress, objectiveProgress, krStatus } from '../src/okr/model.js';
import { robustScore, velocitySignal, scopeSignal, agingSignal } from '../src/signals.js';
import { createRNG, percentile, triangular } from '../src/random.js';
import { sprintsUntilDone, deliveryInSprints } from '../src/flow-forecast.js';
import { simulateSchedule } from '../src/montecarlo-schedule.js';
import { resolveDeadline, jaccard, dedupe } from '../src/meeting/verify.js';
import { hhmmss, mergeConsecutive, blocks } from '../src/meeting/types.js';
import { verifySlackSignature } from '../src/integrations/signature.js';
import { idempotent, InMemoryRegistry } from '../src/integrations/idempotency.js';

test('RICE, WSJF and stable ordering', () => {
  assert.equal(rice({ id: 'a', title: 'x', reach: 1000, impact: 2, confidence: 0.8, effort: 4 }), 400);
  assert.equal(rice({ id: 'a', title: 'x', reach: 1000, impact: 2, confidence: 0.8, effort: 0 }), 0);
  assert.equal(wsjf({ id: 'a', title: 'x', value: 8, urgency: 5, risk: 3, size: 4 }), 4);
  const items = [{ id: 'b', n: 400 }, { id: 'a', n: 400 }, { id: 'c', n: 900 }];
  assert.deepEqual(sortBy(items, i => i.n).map(x => x.item.id), ['c', 'a', 'b']);
  assert.ok(validateRICE({ id: 'a', title: 'x', reach: 1, impact: 1, confidence: 0, effort: 1 }).some(m => m.includes('confidence')));
  assert.ok(validateRICE({ id: 'a', title: 'x', reach: 1, impact: 20, confidence: 1, effort: 1 }).some(m => m.includes('impact')));
  assert.deepEqual(validateRICE({ id: 'a', title: 'x', reach: 1, impact: 2, confidence: 1, effort: 1 }), []);
});

test('critical path: durations, slack and path', () => {
  const r = criticalPath([
    { id: 'A', name: 'A', duration: 3, depends: [] }, { id: 'B', name: 'B', duration: 4, depends: ['A'] },
    { id: 'C', name: 'C', duration: 2, depends: ['A'] }, { id: 'D', name: 'D', duration: 5, depends: ['B', 'C'] },
    { id: 'E', name: 'E', duration: 1, depends: ['D'] }
  ]);
  assert.equal(r.totalDuration, 13);
  assert.deepEqual(r.path, ['A', 'B', 'D', 'E']);
  const c = r.activities.find(a => a.id === 'C')!;
  assert.equal(c.slack, 2); assert.equal(c.critical, false);
  assert.equal(r.activities.find(a => a.id === 'D')!.es, 7);
});

test('circular and nonexistent dependencies are rejected', () => {
  assert.throws(() => topologicalOrder([{ id: 'A', name: 'A', duration: 1, depends: ['B'] }, { id: 'B', name: 'B', duration: 1, depends: ['A'] }]), /circular/i);
  assert.throws(() => topologicalOrder([{ id: 'A', name: 'A', duration: 1, depends: ['Z'] }]), /does not exist/);
});

test('sprint capacity and expected velocity', () => {
  const c = sprintCapacity([
    { name: 'Ana', percent: 1, absenceDays: 1, role: 'dev' }, { name: 'Bruno', percent: 0.5, absenceDays: 0, role: 'dev' }
  ], 10);
  assert.equal(c.available, 14); assert.equal(c.plannable, 9.8);
  assert.equal(expectedVelocity([20, 30, 25], 80, 100), 20);
});

test('risks: score, level, expected value, matrix and overdue reviews', () => {
  assert.equal(score({ probability: 3, impact: 4 }), 12);
  assert.deepEqual([4, 5, 10, 15, 25].map(level), ['low', 'medium', 'high', 'critical', 'critical']);
  const base = { id: 'R1', description: 'If the API changes without notice, the client fails and we lose sales.', category: 'technical', probability: 3, impact: 4, response: 'mitigate',
    mitigation: 'Versioned contract', contingency: '', trigger: '', owner: 'ana', status: 'open', nextReview: '2027-01-10', financialImpact: 10000 } as RiskT;
  assert.equal(emv(base), 3000);
  assert.equal(emv({ ...base, financialImpact: undefined }), null);
  const m = matrix([{ ...base, probability: 5, impact: 1 }, { ...base, probability: 1, impact: 5 }, { ...base, status: 'closed' }]);
  assert.equal(m[0][0], 1); assert.equal(m[4][4], 1); assert.equal(m.flat().reduce((s, v) => s + v, 0), 2);
  assert.equal(overdueRisks([base, { ...base, id: 'R2', nextReview: '2027-02-01' }], '2027-01-20').length, 1);
});

test('OKR: progress (goals that go up and down) and status', () => {
  const kr = (initial: number, goal: number, current: number) => ({ id: 'k', text: 'key result text', initial, goal, current, unit: '', dataSource: 'dashboard', confidence: 0.5, type: 'aspirational' as const });
  assert.equal(krProgress(kr(10, 5, 7.5)), 0.5);
  assert.equal(krProgress(kr(0, 100, 150)), 1);
  assert.equal(krProgress(kr(0, 100, -5)), 0);
  assert.equal(objectiveProgress({ id: 'o', text: 'inspiring objective', cycle: '2027-Q1', owner: 'ana', initiatives: [], krs: [kr(0, 100, 100), kr(0, 100, 0)] }), 0.5);
  const k = kr(0, 100, 50);
  assert.deepEqual([0.3, 0.5, 0.8, 0.9].map(f => krStatus(k, f)), ['ahead', 'on-track', 'behind', 'at-risk']);
});

test('signals: robust score, velocity drop, scope and aging', () => {
  assert.equal(robustScore([10, 12, 11, 13, 12], 12), 0);
  assert.ok(Math.abs(robustScore([10, 12, 11, 13, 12], 12 - 3 * 1.4826) + 3) < 1e-9);
  assert.equal(velocitySignal([10, 12, 11], 1), null);
  assert.equal(velocitySignal([10, 12, 11, 13, 12], 5)?.severity, 'alert');
  assert.equal(velocitySignal([10, 12, 11, 13, 12], 11), null);
  assert.equal(scopeSignal(100, 125)?.severity, 'alert');
  assert.equal(scopeSignal(100, 112)?.severity, 'attention');
  assert.equal(scopeSignal(100, 105), null);
  const s = agingSignal([{ id: 'T1', title: 'a', daysInProgress: 8, blocked: false }, { id: 'T2', title: 'b', daysInProgress: 3, blocked: false }, { id: 'T3', title: 'c', daysInProgress: 6, blocked: true }], 5);
  assert.deepEqual(s.map(x => [x.id, x.severity]), [['aging-T1', 'attention'], ['aging-T3', 'alert']]);
});

test('pseudo-random generator: reference values (Mulberry32), percentile and triangular', () => {
  const r7 = createRNG(7), r42 = createRNG(42);
  const arr = (r: () => number) => [r(), r(), r()].map(x => +x.toFixed(10));
  assert.deepEqual(arr(r7), [0.0117047532, 0.0619582576, 0.9769076328]);      // reference computed independently in Python
  assert.deepEqual(arr(r42), [0.6011037519, 0.448290559, 0.8524657935]);
  assert.equal(percentile([1, 2, 3, 4], 0.5), 2); assert.equal(percentile([1, 2, 3, 4], 0.85), 4); assert.ok(Number.isNaN(percentile([], 0.5)));
  assert.equal(triangular(createRNG(1), 5, 5, 5), 5);
  const rng = createRNG(3); let sum = 0; const N = 20000;
  for (let i = 0; i < N; i++) { const v = triangular(rng, 2, 4, 9); assert.ok(v >= 2 && v <= 9); sum += v; }
  assert.ok(Math.abs(sum / N - 5) < 0.05);                                      // triangular mean = (min+mode+max)/3 = 5
});

test('flow forecast and schedule Monte Carlo', () => {
  const p = sprintsUntilDone([10], 25, 500);
  assert.equal(p.p50, 3); assert.equal(p.p85, 3); assert.deepEqual(p.distribution, [{ sprints: 3, probability: 1 }]);
  assert.throws(() => sprintsUntilDone([], 10), /History/);
  assert.throws(() => sprintsUntilDone([0, 0], 10), /History/);
  const e = deliveryInSprints([10], 3, 200); assert.deepEqual(e, { p15: 30, p50: 30, p85: 30 });
  const h = [8, 10, 12];
  const q = sprintsUntilDone(h, 40, 4000);
  assert.ok(q.p50 >= 4 && q.p50 <= 5 && q.p95 >= q.p85 && q.p85 >= q.p50);
  const s = simulateSchedule([{ id: 'A', name: 'A', duration: 1, depends: [] }], [{ id: 'A', optimistic: 2, likely: 4, pessimistic: 6 }], 4000);
  assert.ok(Math.abs(s.mean - 4) < 0.1 && s.min >= 2 && s.max <= 6 && s.criticalityIndex.A === 1);
  assert.throws(() => simulateSchedule([{ id: 'A', name: 'A', duration: 1, depends: [] }], []), /missing/);
});

test('relative deadlines in English', () => {
  const d = '2027-03-10';                                                          // Wednesday
  assert.equal(resolveDeadline('today', d), '2027-03-10');
  assert.equal(resolveDeadline('Tomorrow', d), '2027-03-11');
  assert.equal(resolveDeadline('by Friday', d), '2027-03-12');
  assert.equal(resolveDeadline('Wednesday', d), '2027-03-17');                     // same weekday = next week
  assert.equal(resolveDeadline('the 15th', d), '2027-03-15');
  assert.equal(resolveDeadline('the 5th', d), '2027-04-05');                       // the day has passed this month: next month
  assert.equal(resolveDeadline('3/5', d), '2028-03-05');                           // explicit month/day already passed: next year (m/d)
  assert.equal(resolveDeadline('5/3', d), '2027-05-03');                           // m/d: May 3, still ahead
  assert.equal(resolveDeadline('2/31', d), null);
  assert.equal(resolveDeadline('soon', d), null);
  assert.equal(resolveDeadline(null, d), null);
});

test('transcripts: timestamp, merged utterances, overlapping blocks; deduplication', () => {
  assert.equal(hhmmss(3725), '01:02:05');
  const u = mergeConsecutive([{ startSec: 0, speaker: 'Ana', text: 'hi' }, { startSec: 10, speaker: 'Ana', text: 'all good' }, { startSec: 50, speaker: 'Ana', text: 'ok' }, { startSec: 55, speaker: 'Bia', text: 'yes' }]);
  assert.deepEqual(u.map(f => f.text), ['hi all good', 'ok', 'yes']);
  assert.deepEqual(blocks(Array.from({ length: 100 }, () => ({ startSec: 0, speaker: 'a', text: 'x' }))), [{ from: 0, to: 60 }, { from: 55, to: 100 }]);
  assert.equal(jaccard('send monthly financial report', 'send monthly financial report'), 1);
  assert.ok(jaccard('send monthly report', 'prepare quarterly presentation') < 0.1);
  const dd = dedupe([{ t: 'send the monthly report to finance', sources: [3] }, { t: 'send the monthly report to finance today', sources: [5] }, { t: 'hire a new vendor', sources: [9] }], x => x.t);
  assert.equal(dd.length, 2); assert.deepEqual(dd[0].sources, [3, 5]);
});

test('Slack signature (example published in the Slack documentation) and time window', () => {
  const secret = '8f742231b10e8888abcd99yyyzzz85a5', ts = '1531420618';
  const body = 'token=xyzz0WbapA4vBCDEFasx0q6G&team_id=T1DC2JH3J&team_domain=testteamnow&channel_id=G8PSS9T3V&channel_name=foobar&user_id=U2CERLKJA&user_name=roadrunner&command=%2Fwebhook-collect&text=&response_url=https%3A%2F%2Fhooks.slack.com%2Fcommands%2FT1DC2JH3J%2F397700885554%2F96rGlfmibIGlgcZRskXaIFfN&trigger_id=398738663015.47445629121.803a0bc887a14d10d2c447fce8b6703c';
  const sig = 'v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503';
  assert.equal(verifySlackSignature(secret, body, sig, ts, 1531420618 + 10), true);
  assert.equal(verifySlackSignature(secret, body + 'x', sig, ts, 1531420618 + 10), false);
  assert.equal(verifySlackSignature(secret, body, sig, ts, 1531420618 + 3600), false);     // too old
  assert.equal(verifySlackSignature(secret, body, undefined, ts), false);
  assert.equal(createHmac('sha256', secret).update(`v0:${ts}:${body}`).digest('hex'), sig.slice(3));
});

test('idempotency: the same key never creates two tasks', async () => {
  let created = 0;
  const board = { name: 'fake', async createTask() { created++; return { id: 'X-' + created, url: 'u' + created, alreadyExisted: false }; }, async comment() {}, async changeStatus() {} } as any;
  const idem = idempotent(board, new InMemoryRegistry());
  const t = { title: 't', description: 'd', idempotencyKey: 'k1' } as any;
  const a = await idem.createTask(t), b = await idem.createTask(t);
  assert.equal(created, 1); assert.equal(a.alreadyExisted, false); assert.equal(b.alreadyExisted, true); assert.equal(b.id, a.id);
});
