// src/structured.ts
import * as z from 'zod/v4';
import type { LLM, Message } from './llm.js';

export async function askJSON<T extends z.ZodType>(llm: LLM, schema: T, msgs: Message[], attempts = 2): Promise<z.infer<T>> {
  let history = [...msgs]; let lastError = '';
  for (let i = 0; i < attempts; i++) {
    const r = await llm.chat(history);
    const raw = r.content.match(/\{[\s\S]*\}|\[[\s\S]*\]/)?.[0] ?? '';
    try {
      const parsed = schema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data;
      lastError = parsed.error.message;
    } catch (e) { lastError = `Invalid JSON: ${(e as Error).message}`; }
    history = [...msgs, { role: 'assistant', content: r.content }, { role: 'user', content: `Your answer did not pass validation: ${lastError.slice(0, 500)}. Fix it and return only the JSON.` }];
  }
  throw new Error(`Invalid output after ${attempts} attempts: ${lastError}`);
}
