// test/analyst.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeLlm } from '../src/llm.js';
import { Toolbox } from '../src/tools.js';
import { Observer } from '../src/observer.js';
import { LexicalEmbedder } from '../src/embeddings.js';
import { LongMemory } from '../src/memory.js';
import { productData } from '../src/tools/data.js';
import { buildAnalyst } from '../src/analyst.js';

test('the analyst finishes, reviews, and records an episode', async () => {
  const llm = new FakeLlm([
    { content: '{"steps":["look up alpha data"]}' },                                           // plan
    { toolCalls: [{ id: '1', name: 'product-data', args: { product: 'alpha' } }] },            // execute: asks for a tool
    m => ({ content: `Facts: ${m.at(-1)!.content}` }),                                         // execute: finishes the step
    m => ({ content: 'Alpha grew from 120 to 150.' }),                                         // synthesize
    { content: 'APPROVED' },                                                                   // review
    { content: 'Always confirm the numbers at the source.' }                                   // recordEpisode
  ]);
  const mem = new LongMemory(new LexicalEmbedder());
  const g = buildAnalyst(llm, new Toolbox().register(productData), mem, new Observer(() => {}));
  const s = await g.invoke({ user: 'ana', goal: 'How did alpha do?' }, { configurable: { thread_id: 't1' } });
  assert.equal(s.approved, true);
  assert.match(s.report, /150/);
  assert.equal((await mem.search('ana', 'alpha numbers source', 5, 0)).length, 1);
});
