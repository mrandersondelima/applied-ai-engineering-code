// src/kit/llm.ts
export interface Msg { role: 'system' | 'user' | 'assistant' | 'tool'; content: string }
export interface Reply { content: string; tokensIn: number; tokensOut: number; model: string; costUSD: number; latencyMs: number }
export interface LLM { name: string; chat(msgs: Msg[], options?: { signal?: AbortSignal; temperature?: number }): Promise<Reply> }

export const countTokens = (s: string) => Math.ceil(s.length / 4);             // approximation: ~4 characters per token

export interface Prices { inputPerMillion: number; outputPerMillion: number }
export const cost = (tIn: number, tOut: number, p: Prices) => +(tIn * p.inputPerMillion / 1e6 + tOut * p.outputPerMillion / 1e6).toFixed(6);

export interface FakeConfig {
  name?: string; prices?: Prices; baseLatencyMs?: number; msPerOutputToken?: number;
  failureRate?: number;                                  // 0..1 (transient errors)
  reply?: (msgs: Msg[]) => string;                       // logic of the fake answer
  sleep?: (ms: number) => Promise<void>;                 // injectable for fast tests
  random?: () => number;
}

export class TransientError extends Error { constructor(m = 'transient failure') { super(m); this.name = 'TransientError'; } }

export function fakeLlm(c: FakeConfig = {}): LLM {
  const prices = c.prices ?? { inputPerMillion: 3, outputPerMillion: 15 };
  const sleep = c.sleep ?? ((ms: number) => new Promise(r => setTimeout(r, ms)));
  const rnd = c.random ?? Math.random;
  return {
    name: c.name ?? 'fake',
    async chat(msgs, o) {
      if (rnd() < (c.failureRate ?? 0)) throw new TransientError();
      const text = (c.reply ?? (m => `Simulated reply to: ${m.at(-1)?.content.slice(0, 40)}`))(msgs);
      const tIn = msgs.reduce((s, m) => s + countTokens(m.content), 0), tOut = countTokens(text);
      const lat = (c.baseLatencyMs ?? 300) + tOut * (c.msPerOutputToken ?? 5);
      if (o?.signal?.aborted) throw new Error('cancelled');
      await sleep(lat);
      if (o?.signal?.aborted) throw new Error('cancelled');
      return { content: text, tokensIn: tIn, tokensOut: tOut, model: c.name ?? 'fake', costUSD: cost(tIn, tOut, prices), latencyMs: lat };
    }
  };
}
