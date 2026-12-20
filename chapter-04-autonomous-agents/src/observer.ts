// src/observer.ts
import { randomUUID } from 'node:crypto';

export type Event =
  | { type: 'start'; goal: string }
  | { type: 'llm'; step: number; ms: number; tokens: number; tools: string[] }
  | { type: 'tool'; step: number; name: string; ms: number; error: boolean }
  | { type: 'guardrail'; rule: string; detail: string }
  | { type: 'approval'; name: string; decision: 'approved' | 'denied' }
  | { type: 'end'; reason: string; steps: number; tokens: number; ms: number };

export class Observer {
  readonly runId = randomUUID();
  readonly events: Array<Event & { ts: string }> = [];
  constructor(private output: (line: string) => void = l => console.error(l)) {}

  record(e: Event) {
    const entry = { ts: new Date().toISOString(), runId: this.runId, ...e };
    this.events.push(entry as any);
    this.output(JSON.stringify(entry));          // goes to stderr/file/log collector
  }
}

export const mask = (s: string) => s
  .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN]')
  .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[EMAIL]')
  .replace(/(Bearer\s+)[\w.-]+/gi, '$1[TOKEN]');
