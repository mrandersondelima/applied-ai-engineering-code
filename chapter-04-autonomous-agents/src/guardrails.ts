// src/guardrails.ts
import type { ToolCall, Msg } from './llm.js';

export interface Policy {
  toolsAllowed: Set<string>;
  needsApproval: Set<string>;                       // sensitive writes
  validateArgs?: (c: ToolCall) => string | null;    // returns the reason for blocking, or null
  maxCallsPerTool?: number;
  maxIdentical?: number;                            // against loops
}

export type Verdict = { ok: true } | { ok: false; reason: string } | { ok: 'approve' };

export class Guard {
  private counts = new Map<string, number>();
  private seen = new Map<string, number>();
  constructor(private p: Policy) {}

  evaluate(c: ToolCall): Verdict {
    if (!this.p.toolsAllowed.has(c.name)) return { ok: false, reason: `Tool not allowed: ${c.name}` };
    const block = this.p.validateArgs?.(c);
    if (block) return { ok: false, reason: block };

    const n = (this.counts.get(c.name) ?? 0) + 1; this.counts.set(c.name, n);
    if (this.p.maxCallsPerTool && n > this.p.maxCallsPerTool)
      return { ok: false, reason: `Limit of ${this.p.maxCallsPerTool} calls to ${c.name} reached` };

    const key = c.name + JSON.stringify(c.args);
    const k = (this.seen.get(key) ?? 0) + 1; this.seen.set(key, k);
    if (this.p.maxIdentical && k > this.p.maxIdentical)
      return { ok: false, reason: 'Identical call repeated: possible loop. Try another approach or finish.' };

    return this.p.needsApproval.has(c.name) ? { ok: 'approve' } : { ok: true };
  }
}

/** Simple output guardrail: do not let sensitive patterns leak. */
export function checkOutput(text: string): string | null {
  if (/\b\d{3}-\d{2}-\d{4}\b/.test(text)) return 'The response contains a national ID number.';
  if (/Bearer\s+[\w.-]{20,}/i.test(text)) return 'The response contains a token.';
  return null;
}

export type Approver = (c: ToolCall, summary: string) => Promise<boolean>;

// In the terminal (for study):
import readline from 'node:readline/promises';
export const terminalApprover: Approver = async (c, summary) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const r = (await rl.question(`Approve? ${summary}\n${JSON.stringify(c.args)} [y/N] `)).trim().toLowerCase();
  rl.close(); return r === 'y';
};

// In tests:
export const alwaysDeny: Approver = async () => false;

export class CircuitBreaker {
  private failures = 0; private openUntil = 0;
  constructor(private limit = 5, private pauseMs = 60_000) {}
  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (Date.now() < this.openUntil) throw new Error('Service temporarily unavailable (circuit open).');
    try { const r = await fn(); this.failures = 0; return r; }
    catch (e) { if (++this.failures >= this.limit) { this.openUntil = Date.now() + this.pauseMs; this.failures = 0; } throw e; }
  }
}
