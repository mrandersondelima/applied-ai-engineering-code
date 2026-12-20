// src/main.ts
import { LlmAnthropic } from './llmAnthropic.js';
import { LexicalEmbedder } from './embeddings.js';   // swap for real embeddings in production
import { LongMemory } from './memory.js';
import { Toolbox } from './tools.js';
import { Observer } from './observer.js';
import { buildAnalyst } from './analyst.js';
import { exchangeRate } from './tools/exchange.js';
import { productData, growth } from './tools/data.js';

const mem = new LongMemory(new LexicalEmbedder(), 'memory.json'); await mem.load();
const tools = new Toolbox().register(exchangeRate).register(productData).register(growth);
const obs = new Observer();
const analyst = buildAnalyst(new LlmAnthropic(), tools, mem, obs);

const output = await analyst.invoke(
  { user: 'ana', goal: "Compare the sales growth of products alpha and gamma between 2025 and 2026 and report today's USD/EUR exchange rate." },
  { configurable: { thread_id: 'ana-1' } }
);
console.log(output.report);
