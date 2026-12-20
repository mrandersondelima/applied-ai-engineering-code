// src/lora/local-client.ts
export interface ChatModel { name: string; chat(msgs: { role: 'system' | 'user' | 'assistant'; content: string }[]): Promise<{ content: string; tokensIn: number; tokensOut: number }> }

/** Client for any server with an API compatible with /v1/chat/completions. `model` can be the adapter's name. */
export function openAICompatibleModel(o: { baseUrl: string; model: string; key?: string; timeoutMs?: number }): ChatModel {
  return { name: o.model, async chat(msgs) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), o.timeoutMs ?? 30_000);
    try {
      const resp = await fetch(`${o.baseUrl.replace(/\/$/, '')}/v1/chat/completions`, {
        method: 'POST', signal: ctl.signal,
        headers: { 'content-type': 'application/json', ...(o.key ? { authorization: `Bearer ${o.key}` } : {}) },
        body: JSON.stringify({ model: o.model, messages: msgs, temperature: 0 })
      });
      if (!resp.ok) throw new Error(`Server responded ${resp.status}`);
      const j = (await resp.json()) as { choices: { message: { content: string } }[]; usage?: { prompt_tokens: number; completion_tokens: number } };
      return { content: j.choices[0]?.message.content ?? '', tokensIn: j.usage?.prompt_tokens ?? 0, tokensOut: j.usage?.completion_tokens ?? 0 };
    } finally { clearTimeout(t); }
  } };
}
