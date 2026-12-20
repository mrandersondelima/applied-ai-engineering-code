// src/llm/client.mjs
import OpenAI from 'openai';
import pino from 'pino';
import { config } from '../config.mjs';

const log = pino();
const PRICES = { 'gpt-6-luna': { input: 0.15, output: 0.60 } };   // US$/1M tokens (example)

export function createLlmClient({ sdk = new OpenAI({ maxRetries: 3, timeout: 30_000 }) } = {}) {
  const spendPerUser = new Map();       // in production: Redis/database, with a date

  return {
    async json({ userId, model = config.DEFAULT_MODEL, system, user, schema, schemaName, maxTokens = 600 }) {
      if ((spendPerUser.get(userId) ?? 0) >= config.DAILY_LIMIT_USD)
        throw Object.assign(new Error('daily spending limit reached'), { status: 429 });

      const t0 = performance.now();
      const r = await sdk.chat.completions.create({
        model, temperature: 0, max_tokens: maxTokens,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        response_format: { type: 'json_schema', json_schema: { name: schemaName, strict: true, schema } },
      });

      const choice = r.choices[0];
      if (choice.finish_reason !== 'stop') throw new Error(`incomplete response: ${choice.finish_reason}`);

      const p = PRICES[model];
      const cost = p ? (r.usage.prompt_tokens * p.input + r.usage.completion_tokens * p.output) / 1e6 : 0;
      spendPerUser.set(userId, (spendPerUser.get(userId) ?? 0) + cost);
      log.info({ event: 'llm.ok', userId, model, tokens: r.usage, cost,
                 ms: Math.round(performance.now() - t0) });

      return JSON.parse(choice.message.content);
    },
  };
}
