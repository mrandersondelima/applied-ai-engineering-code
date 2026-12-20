// src/project/cli.ts
import * as readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { openAICompatibleModel } from '../lora/local-client.js';
import { handle, type Tools } from './assistant.js';
import { WRITER_PROMPT } from './prompts.js';

const EXTRACTOR_SYSTEM = 'Extract the fields from the customer\'s message and answer only with JSON: {"type","order","urgency"}.';

// Demonstration tools (in production, they would call the order system)
const tools: Tools = {
  async lookupOrder(number) { return number === '123456' ? { number, status: 'shipped', estimate: '12/22' } : null; },
  policy(type) { return type === 'exchange' ? 'Exchanges within 30 days with the product unused.' : null; }
};

const extractor = openAICompatibleModel({ baseUrl: process.env.EXTRACTOR_URL ?? 'http://localhost:8000', model: process.env.EXTRACTOR_MODEL ?? 'extractor-v1', key: process.env.EXTRACTOR_KEY });
const writer = openAICompatibleModel({ baseUrl: process.env.WRITER_URL ?? 'http://localhost:8000', model: process.env.WRITER_MODEL ?? 'writer', key: process.env.WRITER_KEY });

const rl = readline.createInterface({ input: stdin, output: stdout });
for (;;) {
  const text = (await rl.question('Customer> ')).trim();
  if (!text || text === 'quit') break;
  const t0 = Date.now();
  const r = await handle({ extractor, writer, tools, extractorPrompt: EXTRACTOR_SYSTEM, writerPrompt: WRITER_PROMPT }, text);
  console.log('Store Plus> ' + r.answer);
  console.log(`[${Date.now() - t0} ms | type=${r.extraction?.type ?? '-'} | escalated=${r.escalated}${r.reason ? ' (' + r.reason + ')' : ''}]`);
}
rl.close();
