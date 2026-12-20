// tests/ai.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.mjs';
import { createAiService } from '../src/services/ai.mjs';
import { sign } from '../src/auth.mjs';

const tickets = {
  async findById(id) {
    return { 1: { id: 1, ownerId: 'u1', subject: 'I want to cancel', body: 'Terrible service!' } }[id];
  },
};

const fakeLlm = {
  calls: [],
  async json(args) {
    this.calls.push(args);
    return { category: 'cancellation', urgency: 2, sentiment: 'negative', suggested_reply: 'We are very sorry...' };
  },
};

async function start() {
  const app = createApp({ aiService: createAiService({ llm: fakeLlm, tickets }) });
  const server = app.listen(0);
  return { server, base: `http://localhost:${server.address().port}` };
}

test('no token => 401', async () => {
  const { server, base } = await start();
  const r = await fetch(`${base}/v1/tickets/1/analysis`, { method: 'POST' });
  assert.equal(r.status, 401);
  server.close();
});

test('the owner analyzes their own ticket; the business rule raises the urgency', async () => {
  const { server, base } = await start();
  const token = sign({ id: 'u1', role: 'customer' });
  const r = await fetch(`${base}/v1/tickets/1/analysis`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.equal(body.urgency, 4);                     // 2 was raised to 4 by the rule in code
  assert.equal(body.meta.prompt, 'analyze-ticket@v1');
  server.close();
});

test('another user has no access => 403 and the LLM is not even called', async () => {
  const { server, base } = await start();
  fakeLlm.calls.length = 0;
  const token = sign({ id: 'u2', role: 'customer' });
  const r = await fetch(`${base}/v1/tickets/1/analysis`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  assert.equal(r.status, 403);
  assert.equal(fakeLlm.calls.length, 0);
  server.close();
});
