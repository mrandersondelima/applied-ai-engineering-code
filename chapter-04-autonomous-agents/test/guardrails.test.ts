// test/guardrails.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as z from 'zod/v4';
import { FakeLlm } from '../src/llm.js';
import { Toolbox } from '../src/tools.js';
import { Guard, alwaysDeny } from '../src/guardrails.js';
import { Observer } from '../src/observer.js';
import { safeAgent } from '../src/safeAgent.js';

test('a denied sensitive action does not run and the model is informed', async () => {
  let ran = false;
  const tools = new Toolbox().register({ name: 'refund', description: 'Refunds', args: z.object({ amount: z.number() }), run: async () => { ran = true; return 'ok'; } });
  const guard = new Guard({ toolsAllowed: new Set(['refund']), needsApproval: new Set(['refund']) });
  const llm = new FakeLlm([
    { toolCalls: [{ id: '1', name: 'refund', args: { amount: 50 } }] },
    { content: 'Understood, I will not issue the refund.' }
  ]);
  const r = await safeAgent(llm, tools, guard, alwaysDeny, new Observer(() => {}), 'Refund 50 dollars');
  assert.equal(ran, false);
  assert.equal(r.reason, 'done');
});
