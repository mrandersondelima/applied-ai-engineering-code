// src/approval.ts
import type { CommandT } from './commands.js';
import type { ChangePlan } from './plan.js';
import type { Role } from './policy.js';

export interface Pending { plan: ChangePlan; approvers: Role[]; expiresAt: number }
export interface Audit { record(e: Record<string, unknown>): Promise<void> }

export class Approvals {
  private pend = new Map<string, Pending>();
  constructor(private audit: Audit, private execute: (c: CommandT) => Promise<string>, private replan: (c: CommandT, who: string) => Promise<ChangePlan>) {}

  async open(plan: ChangePlan, approvers: Role[], expiresInMin: number) {
    this.pend.set(plan.id, { plan, approvers, expiresAt: Date.now() + expiresInMin * 60_000 });
    await this.audit.record({ event: 'request', plan: plan.id, by: plan.requester, command: plan.command, hash: plan.hash });
  }

  async approve(id: string, who: string, role: Role) {
    const p = this.pend.get(id);
    if (!p) throw new Error('Request does not exist or was already handled');
    if (Date.now() > p.expiresAt) { this.pend.delete(id); await this.audit.record({ event: 'expired', plan: id }); throw new Error('Request expired'); }
    if (who === p.plan.requester) throw new Error('The requester cannot approve');
    if (!p.approvers.includes(role)) throw new Error('Role without authority to approve');
    const fresh = await this.replan(p.plan.command, p.plan.requester);
    if (fresh.hash !== p.plan.hash) { this.pend.delete(id); await this.audit.record({ event: 'plan-changed', plan: id }); throw new Error('The state changed since the request; make the request again'); }
    this.pend.delete(id);                                             // single use: prevents duplicate execution
    await this.audit.record({ event: 'approved', plan: id, by: who, hash: p.plan.hash });
    try {
      const output = await this.execute(p.plan.command);
      await this.audit.record({ event: 'executed', plan: id, result: 'ok' });
      return output;
    } catch (e) { await this.audit.record({ event: 'failed', plan: id, error: (e as Error).message }); throw e; }
  }

  async deny(id: string, who: string) { if (this.pend.delete(id)) await this.audit.record({ event: 'denied', plan: id, by: who }); }
}
