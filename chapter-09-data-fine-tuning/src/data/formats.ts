// src/data/formats.ts
import type { ChatExample } from './schema.js';

export const exampleToOpenAI = (e: ChatExample) => ({ messages: e.messages });

/** Conversation format in the Gemini style (fields according to the documentation at the time of writing; check before using). */
export function exampleToGemini(e: ChatExample) {
  const system = e.messages.filter(m => m.role === 'system').map(m => m.content).join('\n');
  const contents = e.messages.filter(m => m.role !== 'system').map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  return system ? { systemInstruction: { role: 'system', parts: [{ text: system }] }, contents } : { contents };
}
