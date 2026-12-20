// test/numbers.test.ts — check of the calculations of chapter 10 (fairness, explainability, risk, costs).
// Run: node --import tsx --test test/numbers.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exactShapley, modelShapley } from '../src/explainability/shapley.js';
import { permutationImportance } from '../src/explainability/permutation.js';
import { metricsByGroup, compare, passesFourFifths, twoProportionTest } from '../src/fairness/metrics.js';
import { reweighingWeights } from '../src/fairness/reweighing.js';
import { calibrationError } from '../src/human/calibration.js';
import { score, level, residual, sortByResidual } from '../src/risk/register.js';
import { pseudonymize, restore, leaked } from '../src/security/pseudonymization.js';
import { tokenCost, monthlyModelCost, costWithTiering, monthlyTotal, share, returnOnInvestment, payback, breakEvenRate } from '../src/costs/tco.js';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('exact Shapley: example from the book, efficiency and irrelevant attribute', () => {
  assert.deepEqual(modelShapley(x => 10 * x[0] + 10 * x[1] + 20 * x[0] * x[1], [1, 1], [0, 0]), [20, 20]);
  const f = (p: boolean[]) => (p[0] ? 5 : 0) + (p[1] ? 3 : 0) + (p[0] && p[2] ? 4 : 0);
  const phi = exactShapley(f, 3);
  near(phi.reduce((s, v) => s + v, 0), f([true, true, true]) - f([false, false, false]));       // sum = f(all) − f(none)
  near(phi[1], 3); near(phi[0], 7); near(phi[2], 2);
  assert.throws(() => exactShapley(() => 0, 11), /1 to 10/);
});

test('permutation importance: only the attribute used by the model matters', () => {
  const rng = (() => { let s = 5; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; })();
  const X = Array.from({ length: 200 }, () => [rng() * 10, rng() * 10]); const y = X.map(l => l[0]);
  const mse = (yy: number[], p: number[]) => -yy.reduce((s, v, i) => s + (v - p[i]) ** 2, 0) / yy.length;
  const r = permutationImportance(Xs => Xs.map(l => l[0]), X, y, mse, 5);
  near(r.base, 0); assert.equal(r.importances[0].feature, 0); assert.ok(r.importances[0].drop > 1); near(r.importances[1].drop, 0);
  assert.throws(() => permutationImportance(Xs => Xs.map(l => l[0]), [], [], mse), /same/);
});

test('fairness metrics by group, four-fifths rule and two-proportion test', () => {
  const rs = [
    ...Array.from({ length: 10 }, (_, i) => ({ group: 'A', actual: (i < 6 ? 1 : 0) as 0 | 1, predicted: (i < 5 ? 1 : 0) as 0 | 1 })),
    ...Array.from({ length: 10 }, (_, i) => ({ group: 'B', actual: (i < 6 ? 1 : 0) as 0 | 1, predicted: (i < 3 ? 1 : 0) as 0 | 1 }))
  ];
  const [A, B] = metricsByGroup(rs);
  assert.deepEqual([A.selectionRate, B.selectionRate, A.tpr, B.tpr, A.baseRate], [0.5, 0.3, 5 / 6, 0.5, 0.6]);
  const c = compare(A, B); near(c.impactRatio, 0.6); near(c.selectionDifference, -0.2);
  assert.equal(passesFourFifths(c.impactRatio), false); assert.equal(passesFourFifths(0.8), true);
  const t = twoProportionTest(50, 100, 65, 100); near(t.z, 2.1457, 1e-3); near(t.pValue, 0.0319, 5e-4);
  assert.deepEqual(twoProportionTest(10, 100, 10, 100), { z: 0, pValue: 1 });
  assert.throws(() => twoProportionTest(1, 0, 1, 1), /Empty/);
});

test('reweighing makes group and label independent', () => {
  const rs = [...[1, 1, 1, 0].map(label => ({ group: 'A', label: label as 0 | 1 })), ...[1, 0, 0, 0].map(label => ({ group: 'B', label: label as 0 | 1 }))];
  const p = reweighingWeights(rs);
  near(p.get('A|1')!, 2 / 3); near(p.get('A|0')!, 2); near(p.get('B|1')!, 2); near(p.get('B|0')!, 2 / 3);
  const rate = (g: string) => { let w1 = 0, w = 0; for (const r of rs.filter(x => x.group === g)) { const pw = p.get(`${g}|${r.label}`)!; w += pw; if (r.label === 1) w1 += pw; } return w1 / w; };
  near(rate('A'), rate('B'));
  assert.throws(() => reweighingWeights([{ group: 'a|b', label: 1 }]), /\|/); assert.throws(() => reweighingWeights([]), /No examples/);
});

test('calibration (ECE): value from the book and validations', () => {
  near(calibrationError([{ confidence: 0.9, correct: true }, { confidence: 0.9, correct: true }, { confidence: 0.9, correct: false }, { confidence: 0.6, correct: true }, { confidence: 0.6, correct: false }], 2), 0.18);
  assert.equal(calibrationError([{ confidence: 1, correct: true }, { confidence: 0, correct: false }]), 0);
  assert.throws(() => calibrationError([]), /No predictions/); assert.throws(() => calibrationError([{ confidence: 1.2, correct: true }]), /between 0 and 1/);
});

test('risk register: score, levels and residual risk (example from the book)', () => {
  assert.equal(score(4, 4), 16); assert.throws(() => score(0, 3), /1 to 5/); assert.throws(() => score(2.5, 3), /1 to 5/);
  assert.deepEqual([4, 5, 9, 10, 15, 16].map(level), ['low', 'medium', 'medium', 'high', 'high', 'critical']);
  const r = { id: 'R1', description: 'prompt injection', owner: 'ana', probability: 4, impact: 4, treatment: 'treat' as const,
    controls: [{ description: 'filters', reducesProbability: 1 }, { description: 'least privilege', reducesProbability: 1, reducesImpact: 1 }] };
  assert.deepEqual(residual(r), { probability: 2, impact: 3, points: 6, level: 'medium' });
  assert.equal(residual({ ...r, controls: [{ description: 'x', reducesProbability: 9, reducesImpact: 9 }] }).points, 1);
  assert.deepEqual(sortByResidual([{ ...r, id: 'low', controls: [{ description: 'x', reducesProbability: 3 }] }, r]).map(x => x.id), ['R1', 'low']);
});

test('reversible pseudonymization, without repeating a token for the same value', () => {
  const { text, map } = pseudonymize('My SSN is 123-45-6789 and my email is ana@x.com. Repeat: ana@x.com');
  assert.equal(text, 'My SSN is [SSN_1] and my email is [EMAIL_2]. Repeat: [EMAIL_2]');
  assert.equal(restore(text, map), 'My SSN is 123-45-6789 and my email is ana@x.com. Repeat: ana@x.com');
  assert.equal(leaked('the customer ana@x.com asked', map), true); assert.equal(leaked('the customer [EMAIL_2] asked', map), false);
});

test('costs: tokens, tiering, ROI, payback and break-even rate', () => {
  const p = { inputPerMillion: 3, outputPerMillion: 15 };
  near(tokenCost(p, 1_000_000, 100_000), 4.5); assert.throws(() => tokenCost(p, -1, 0), /negative/);
  const profile = { conversations: 1000, avgInputTokens: 2000, avgOutputTokens: 500 };
  near(monthlyModelCost(p, profile), 6 + 7.5);
  const small = { inputPerMillion: 0.3, outputPerMillion: 1.2 };
  near(costWithTiering(small, p, profile, 0.7), 0.7 * (0.6 + 0.6) + 0.3 * 13.5);
  assert.equal(costWithTiering(small, p, profile, 0), monthlyModelCost(p, profile)); assert.throws(() => costWithTiering(small, p, profile, 1.5), /between 0 and 1/);
  const lines = [{ name: 'model', usdPerMonth: 600 }, { name: 'infra', usdPerMonth: 400 }];
  assert.equal(monthlyTotal(lines), 1000); assert.equal(share(lines, 'model'), 0.6); assert.throws(() => share(lines, 'x'), /not found/);
  assert.equal(returnOnInvestment(150, 100), 0.5); assert.equal(payback(12000, 3000), 4); assert.equal(payback(1, 0), Infinity);
  near(breakEvenRate(1000, 500, 4), 0.5); assert.throws(() => breakEvenRate(1, 0, 1), /positive/);
});
