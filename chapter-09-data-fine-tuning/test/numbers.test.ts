// test/numbers.test.ts — check of the numbers and statistics of chapter 9 (no network, no GPU).
// Run: node --import tsx --test test/numbers.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { train } from '../src/fundamentals/gradient.js';
import { trainingTokens, trainingCostUSD, steps } from '../src/fundamentals/training-cost.js';
import { estimateMemoryGB, loraParams } from '../src/lora/memory.js';
import { quantizeAbsmax } from '../src/lora/quantization.js';
import { wilson, pairedBootstrap, exactMcNemar, discordant, sizePerGroup } from '../src/evaluation/statistics.js';
import { confusionMatrix, metricsPerClass, summary, tokenF1, evaluateExtraction, INVALID } from '../src/evaluation/metrics.js';
import { decidePromotion } from '../src/evaluation/gate.js';
import { psi, classifyPSI } from '../src/operation/drift.js';
import { shouldRetrain } from '../src/operation/retrain.js';
import { breakEvenVolume, hostedCostPerThousand } from '../src/operation/hosting.js';
import { paybackAnalysis } from '../src/decision/payback.js';
import { cohenKappa } from '../src/data/kappa.js';
import { ssnValid, luhnValid, maskPII } from '../src/data/pii.js';
import { partitionOfGroup, split } from '../src/data/split.js';

const near = (a: number, b: number, tol = 1e-3) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('gradient descent: w = 0, 1, 1.5, 1.75 and loss 10, 2.5, 0.625 (values from the book)', () => {
  const h = train([{ x: 1, y: 2 }, { x: 2, y: 4 }], 0.1, 5);
  assert.deepEqual(h.slice(0, 4).map(p => p.w), [0, 1, 1.5, 1.75]);
  assert.deepEqual(h.slice(0, 3).map(p => p.loss), [10, 2.5, 0.625]);
  assert.ok(h[5].loss < h[4].loss);
});

test('training cost, steps and memory', () => {
  assert.equal(trainingCostUSD(trainingTokens(Array(1000).fill(500), 3), 8), 12);
  assert.equal(steps(1000, 8, 3), 375);
  assert.equal(loraParams(4096, 4096, 8), 65536);
  assert.equal(estimateMemoryGB(7e9, 'full').totalGB, 112);
  near(estimateMemoryGB(7e9, 'lora_fp16', 4_194_304).totalGB, 14.067, 0.01);
  near(estimateMemoryGB(7e9, 'qlora_4bit', 4_194_304).totalGB, 3.567, 0.01);
});

test('4-bit absmax quantization (example from the book)', () => {
  const r = quantizeAbsmax([0.1, -0.5, 0.25, 0.9], 4);
  assert.deepEqual(r.q, [1, -4, 2, 7]); near(r.scale, 7.778, 0.001); near(r.maxError, 0.0286, 0.0005);
  assert.deepEqual(quantizeAbsmax([0, 0], 8).q, [0, 0]);
  assert.ok(quantizeAbsmax([0.31, -0.77, 0.52], 8).maxError < quantizeAbsmax([0.31, -0.77, 0.52], 4).maxError);
});

test('statistics: Wilson, exact McNemar, paired bootstrap, sample size', () => {
  const [lo, hi] = wilson(8, 10); near(lo, 0.4902, 0.001); near(hi, 0.9433, 0.001);     // classic Wilson interval values for 8/10
  assert.deepEqual(wilson(0, 0), [0, 1]);
  near(exactMcNemar(2, 10), 79 / 4096 * 2, 1e-9);
  assert.equal(exactMcNemar(5, 5), 1); assert.equal(exactMcNemar(0, 0), 1);
  assert.deepEqual(discordant([1, 1, 0, 0, 1], [0, 1, 1, 1, 1]), { b: 1, c: 2 });
  assert.equal(sizePerGroup(0.10, 0.15), 683);
  assert.throws(() => sizePerGroup(0.1, 0.1), /Equal/);
  const b = pairedBootstrap([0, 0, 0, 0], [1, 1, 1, 1], 500); assert.equal(b.difference, 1); assert.deepEqual(b.ci95, [1, 1]);
  const c = pairedBootstrap([1, 0, 1, 0, 1, 0, 1, 0], [1, 1, 1, 0, 1, 1, 1, 1], 2000); assert.ok(c.ci95[0] <= c.difference && c.difference <= c.ci95[1]);
  assert.throws(() => pairedBootstrap([1], [1, 0]), /same/);
});

test('confusion matrix, per-class F1 and summary', () => {
  const mc = confusionMatrix(['a', 'a', 'b', 'b'], ['a', 'b', 'b', 'x'], ['a', 'b']);
  assert.deepEqual(mc.m, [[1, 1, 0], [0, 1, 1]]); assert.equal(mc.columns.at(-1), INVALID);
  const ms = metricsPerClass(mc);
  near(ms[0].f1, 2 / 3, 1e-9); assert.equal(ms[1].f1, 0.5);
  const r = summary(ms); assert.equal(r.accuracy, 0.5); near(r.macroF1, 7 / 12, 1e-9);
  assert.throws(() => confusionMatrix(['z'], ['a'], ['a']), /Unknown/);
});

test('token F1 and extraction evaluation (invalid output counts as a total error)', () => {
  near(tokenF1('the refund request form', 'refund request urgent'), 4 / 7, 1e-9);
  assert.equal(tokenF1('', ''), 1); assert.equal(tokenF1('a', 'b'), 0);
  assert.equal(tokenF1('Refund!', 'refund'), 1);
  const exp = { type: 'refund', order: 'A-1', urgency: 'high' };
  assert.equal(evaluateExtraction(exp, '{"type":"refund","order":"A-1","urgency":"high"}').exact, true);
  assert.equal(evaluateExtraction(exp, 'not json').valid, false);
  assert.equal(evaluateExtraction(exp, '{"type":"refund"}').predictedType, INVALID);
  assert.equal(evaluateExtraction(exp, '{"type":"exchange","order":"A-1","urgency":"high"}').typeOk, false);
});

test('promotion gate: approves only when all criteria pass', () => {
  const base = { exact: 0.70, validJson: 0.95, general: 0.80, p95Ms: 900, costPerThousandUSD: 5 };
  const crit = { gainMin: 0.03, jsonValidMin: 0.98, dropGeneralMax: 0.03, p95MaxMs: 800, costMaxPerThousandUSD: 3 };
  assert.deepEqual(decidePromotion(base, { exact: 0.78, validJson: 0.99, general: 0.79, p95Ms: 600, costPerThousandUSD: 1 }, [0.03, 0.13], crit), { approved: true, reasons: [] });
  const bad = decidePromotion(base, { exact: 0.71, validJson: 0.9, general: 0.7, p95Ms: 1000, costPerThousandUSD: 9 }, [-0.02, 0.04], crit);
  assert.equal(bad.approved, false); assert.equal(bad.reasons.length, 6);
});

test('drift (PSI) and retraining policy', () => {
  near(psi([50, 30, 20], [40, 30, 30]), 0.0629, 0.0001);
  assert.equal(psi([1, 1], [1, 1]), 0);
  assert.deepEqual([0.05, 0.1, 0.25, 0.3].map(classifyPSI), ['stable', 'moderate', 'moderate', 'large']);
  assert.throws(() => psi([1], [1, 2]), /different sizes/); assert.throws(() => psi([0, 0], [1, 1]), /mass/);
  assert.equal(shouldRetrain({ psi: 0.1, accuracyDrop: 0.01, newCorrections: 10, daysSinceTraining: 20 }).retrain, false);
  assert.equal(shouldRetrain({ psi: 0.3, accuracyDrop: 0.05, newCorrections: 300, daysSinceTraining: 180 }).reasons.length, 4);
});

test('hosting and return on investment (values from the book comments)', () => {
  assert.equal(breakEvenVolume(730, 6.1), 119_673); near(hostedCostPerThousand(730, 400_000), 1.825, 1e-9);
  assert.equal(hostedCostPerThousand(730, 0), Infinity); assert.throws(() => breakEvenVolume(1, 0), /positive/);
  const r = paybackAnalysis({ inputTokens: 2000, outputTokens: 80, inputUSDperM: 3, outputUSDperM: 15 }, { inputTokens: 250, outputTokens: 80, inputUSDperM: 0.3, outputUSDperM: 1.2 }, 1_000_000, 6050);
  near(r.monthlySavingsUSD, 7029, 0.01); near(r.monthsToPayback, 0.86, 0.005); near(r.volumeForPaybackIn12Months, 71_726, 1);
});

test("Cohen's kappa, US validators and PII masking", () => {
  assert.equal(cohenKappa(['y', 'y', 'n', 'n'], ['y', 'n', 'n', 'n']), 0.5);
  assert.equal(cohenKappa(['a', 'a'], ['a', 'a']), 1);
  assert.equal(ssnValid('123-45-6789'), true); assert.equal(ssnValid('000-12-3456'), false); assert.equal(ssnValid('666-12-3456'), false); assert.equal(ssnValid('923-45-6789'), false); assert.equal(ssnValid('123-00-6789'), false); assert.equal(ssnValid('123-45-0000'), false);
  assert.equal(luhnValid('4539 1488 0343 6467'), true); assert.equal(luhnValid('4539148803436468'), false);
  const m = maskPII('ssn 123-45-6789, card 4539 1488 0343 6467, email ana@shop.example.com, phone (512) 555-0143, order 000-12-3456');
  assert.deepEqual(m.count, { ssn: 1, card: 1, email: 1, phone: 1 });
  assert.ok(m.text.includes('<SSN>') && m.text.includes('<EMAIL>') && m.text.includes('000-12-3456'));   // an invalid SSN is not masked
});

test('group split is deterministic and leak-free across partitions', () => {
  assert.equal(partitionOfGroup('customer-1'), partitionOfGroup('customer-1'));
  const items = Array.from({ length: 3000 }, (_, i) => ({ id: i, customer: `c${i % 500}` }));
  const d = split(items, x => x.customer);
  assert.equal(d.train.length + d.validation.length + d.test.length, 3000);
  const groupsOf = (p: typeof d.train) => new Set(p.map(x => x.customer));
  for (const c of groupsOf(d.test)) assert.ok(!groupsOf(d.train).has(c) && !groupsOf(d.validation).has(c));
  const f = d.train.length / 3000; assert.ok(f > 0.72 && f < 0.88, `train = ${f}`);
});
