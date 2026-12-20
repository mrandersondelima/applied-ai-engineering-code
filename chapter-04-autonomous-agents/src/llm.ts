// src/llm.ts
export interface ToolCall { id: string; name: string; args: Record<string, unknown>; }
export interface Msg {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCalls?: ToolCall[];   // when the assistant asks for tools
  toolCallId?: string;      // when role = 'tool': which request it answers
}
export interface ToolSpec { name: string; description: string; schema: Record<string, unknown>; }
export interface Reply { content: string; toolCalls: ToolCall[]; tokens?: number; }

export interface LLM {
  chat(msgs: Msg[], tools?: ToolSpec[]): Promise<Reply>;
}

// Fake, deterministic LLM, for study and tests: returns pre-programmed replies in order.
export class FakeLlm implements LLM {
  public calls: Msg[][] = [];
  constructor(private script: Array<Partial<Reply> | ((msgs: Msg[]) => Partial<Reply>)>) {}
  async chat(msgs: Msg[]): Promise<Reply> {
    this.calls.push(structuredClone(msgs));
    const item = this.script.shift();
    if (!item) throw new Error('FakeLlm: script exhausted');
    const r = typeof item === 'function' ? item(msgs) : item;
    return { content: r.content ?? '', toolCalls: r.toolCalls ?? [], tokens: r.tokens ?? 0 };
  }
}
