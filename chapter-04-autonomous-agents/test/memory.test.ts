// test/memory.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LexicalEmbedder } from '../src/embeddings.js';
import { LongMemory } from '../src/memory.js';

test('retrieves a relevant fact and isolates users', async () => {
  const m = new LongMemory(new LexicalEmbedder());
  await m.remember('ana', 'Ana would prefer the report format with a spreadsheet and bar charts');
  await m.remember('ana', 'Ana lives in Boston and works with data');
  await m.remember('bruno', 'Bruno would prefer short text for every report');
  const r = await m.search('ana', 'which report format does she prefer?');
  assert.match(r[0].text, /spreadsheet/);
  assert.ok(r.every(f => f.user === 'ana'));
});
