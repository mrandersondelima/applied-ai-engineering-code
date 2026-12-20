// src/multi/agent.ts
import type { LLM } from '../llm.js';
import { Toolbox } from '../tools.js';
import { runAgent } from '../agent.js';

export class Agent {
  constructor(public name: string, public role: string, private llm: LLM, private tools = new Toolbox()) {}

  async act(task: string, context = ''): Promise<string> {
    const r = await runAgent(this.llm, this.tools, `${task}${context ? `\n\nContext:\n${context}` : ''}`, {
      system: `You are ${this.name}. Your role: ${this.role}. Answer objectively and only within your role.`, maxSteps: 5
    });
    return r.reason === 'done' ? r.response : `[${this.name} did not finish: ${r.reason}]`;
  }
}
