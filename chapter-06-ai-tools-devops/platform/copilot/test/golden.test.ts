// platform/copilot/test/golden.test.ts (skeleton)
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { classifyPod } from '../../../src/pod-diagnosis.js';   // adjust the path to your structure

const cases = readdirSync('test/golden').filter(f => f.endsWith('.json')).map(f => ({ f, ...JSON.parse(readFileSync(`test/golden/${f}`, 'utf8')) }));
for (const c of cases) test(`golden: ${c.f}`, () => {
  const h = classifyPod(c.input.pod);
  assert.ok(h.some(x => x.cause.includes(c.expected.causeContains)), `expected a cause containing "${c.expected.causeContains}", got ${JSON.stringify(h.map(x => x.cause))}`);
});
