// src/tools/exchange.ts
import * as z from 'zod/v4';
import type { Tool } from '../tools.js';
import { withRetry } from '../util.js';
import { CircuitBreaker } from '../guardrails.js';

const breaker = new CircuitBreaker(5, 60_000);
const Args = z.object({ from: z.string().length(3), to: z.string().length(3) });

export const exchangeRate: Tool<typeof Args> = {
  name: 'exchange-rate',
  description: 'Current exchange rate between two currencies (3-letter codes, e.g.: USD and EUR). Read-only.',
  args: Args,
  async run({ from, to }) {
    const url = `https://api.frankfurter.dev/v1/latest?base=${from.toUpperCase()}&symbols=${to.toUpperCase()}`;
    const j: any = await breaker.run(() => withRetry(async () => {
      const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    }));
    const rate = j.rates?.[to.toUpperCase()];
    if (typeof rate !== 'number') throw new Error('API response without the expected rate');
    return `1 ${from.toUpperCase()} = ${rate} ${to.toUpperCase()} (date ${j.date})`;
  }
};
