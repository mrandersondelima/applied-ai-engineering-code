// packages/core/src/rag/http-provider.ts
import type { Embedder, LanguageModel } from './types.js';

export interface ProviderConfig { baseUrl: string; apiKey: string; model: string }

async function post(cfg: ProviderConfig, path: string, body: unknown): Promise<any> {
  const r = await fetch(`${cfg.baseUrl}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000)
  });
  if (!r.ok) throw new Error(`Provider responded ${r.status}`); // do not include the body: it may echo data
  return r.json();
}

export class CompatibleModel implements LanguageModel {
  constructor(private cfg: ProviderConfig) {}
  async generate(p: { system: string; user: string }) {
    const j = await post(this.cfg, '/chat/completions', {
      model: this.cfg.model, temperature: 0,
      messages: [{ role: 'system', content: p.system }, { role: 'user', content: p.user }]
    });
    return {
      text: String(j.choices?.[0]?.message?.content ?? ''),
      usage: { inputTokens: Number(j.usage?.prompt_tokens ?? 0), outputTokens: Number(j.usage?.completion_tokens ?? 0) }
    };
  }
}

export class CompatibleEmbedding implements Embedder {
  constructor(private cfg: ProviderConfig, readonly dimension: number) {}
  async embed(texts: string[]): Promise<number[][]> {
    const j = await post(this.cfg, '/embeddings', { model: this.cfg.model, input: texts });
    const vectors = (j.data as { embedding: number[] }[]).map(d => d.embedding);
    return vectors.map(v => { const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0)); return n === 0 ? v : v.map(x => x / n); });
  }
}
