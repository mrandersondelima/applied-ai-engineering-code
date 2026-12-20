// src/llm.ts
export interface Message { role: 'system' | 'user' | 'assistant'; content: string }
export interface LLM { chat(msgs: Message[]): Promise<{ content: string; tokens?: { input: number; output: number } }> }

/** Fake model for tests: returns preprogrammed answers in order. */
export class FakeLlm implements LLM {
  calls: Message[][] = [];
  constructor(private script: string[]) {}
  async chat(msgs: Message[]) { this.calls.push(msgs); return { content: this.script.shift() ?? '{}' }; }
}
