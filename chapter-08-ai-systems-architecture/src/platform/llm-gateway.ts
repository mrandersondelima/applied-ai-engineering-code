// src/platform/llm-gateway.ts
import { TransientError, type LLM, type Reply } from '../kit/llm.js';

export class BudgetError extends Error { constructor(readonly team: string) { super(`Budget of team ${team} exhausted`); this.name = 'BudgetError'; } }

export class Accounting {
  private byTeam = new Map<string, { costUSD: number; calls: number; tokensIn: number; tokensOut: number }>();
  record(team: string, r: Reply) {
    const a = this.of(team); a.costUSD += r.costUSD; a.calls++; a.tokensIn += r.tokensIn; a.tokensOut += r.tokensOut; this.byTeam.set(team, a);
  }
  of(team: string) { return this.byTeam.get(team) ?? { costUSD: 0, calls: 0, tokensIn: 0, tokensOut: 0 }; }
  get all() { return Object.fromEntries(this.byTeam); }
}

export function llmGateway(o: { providers: LLM[]; team: string; accounting: Accounting; budgetUSD?: number; tryOther?: (e: unknown) => boolean }): LLM {
  if (!o.providers.length) throw new Error('Provide at least one provider');
  const tryOther = o.tryOther ?? (e => e instanceof TransientError);
  return {
    name: `gateway(${o.providers.map(p => p.name).join('>')})`,
    async chat(msgs, op) {
      if (o.budgetUSD !== undefined && o.accounting.of(o.team).costUSD >= o.budgetUSD) throw new BudgetError(o.team);
      let last: unknown;
      for (const p of o.providers) {
        try { const r = await p.chat(msgs, op); o.accounting.record(o.team, r); return r; }
        catch (e) { last = e; if (!tryOther(e)) throw e; }        // permanent error (e.g., an invalid request): there is no point in switching providers
      }
      throw last;
    }
  };
}
