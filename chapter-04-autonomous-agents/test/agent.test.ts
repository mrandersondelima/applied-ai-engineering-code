// test/agent.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as z from 'zod/v4';
import { FakeLlm } from '../src/llm.js';
import { Toolbox } from '../src/tools.js';
import { runAgent } from '../src/agent.js';

const tools = new Toolbox().register({
  name: 'add', description: 'Adds two numbers', args: z.object({ a: z.number(), b: z.number() }),
  run: async ({ a, b }) => String(a + b)
});

test('agent uses the tool and finishes', async () => {
  const llm = new FakeLlm([
    { toolCalls: [{ id: 't1', name: 'add', args: { a: 2, b: 3 } }] },
    msgs => ({ content: `The result is ${msgs.at(-1)!.content}.` })      // reads the tool result
  ]);
  const r = await runAgent(llm, tools, 'What is 2+3?');
  assert.equal(r.reason, 'done');
  assert.equal(r.response, 'The result is 5.');
  assert.equal(r.steps, 2);
});

test('an argument error goes back to the model, it does not crash the agent', async () => {
  const llm = new FakeLlm([
    { toolCalls: [{ id: 't1', name: 'add', args: { a: 'two', b: 3 } }] },
    { content: 'Sorry, I could not.' }
  ]);
  const r = await runAgent(llm, tools, 'Add two and 3');
  assert.match(r.history.find(m => m.role === 'tool')!.content, /^ERROR/);
});

test('the step limit prevents an infinite loop', async () => {
  const loop = Array.from({ length: 20 }, (_, i) => ({ toolCalls: [{ id: `t${i}`, name: 'add', args: { a: 1, b: 1 } }] }));
  const r = await runAgent(new FakeLlm(loop), tools, 'x', { maxSteps: 3 });
  assert.equal(r.reason, 'limit-steps');
});
