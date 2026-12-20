// src/hitl/approval.ts
import { createHash } from 'node:crypto';
import type { Action } from './policy.js';
import { canonicalJson, type AuditTrail } from './audit.js';

export type ProposalState = 'pending' | 'approved' | 'rejected' | 'expired' | 'executed' | 'failed';
export interface Proposal {
  id: string; action: Action; hash: string; requester: string; reason: string; evidence: string[]; required: 1 | 2;
  approvals: { by: string; at: number }[]; state: ProposalState; createdAt: number; expiresAt: number; rejectionReason?: string; result?: unknown; error?: string;
}

export const hashAction = (a: Action) => createHash('sha256').update(canonicalJson(a)).digest('hex');

export class ApprovalGate {
  private m = new Map<string, Proposal>(); private seq = 0;
  constructor(private o: { canApprove: (approver: string, action: Action) => boolean; ttlMs?: number; now?: () => number; audit?: AuditTrail }) {}
  private now() { return (this.o.now ?? Date.now)(); }
  private log(type: string, actor: string, p: Proposal, extra: Record<string, unknown> = {}) { this.o.audit?.log(type, actor, { proposalId: p.id, hash: p.hash, action: p.action.type, ...extra }, p.id); }

  propose(action: Action, o: { requester: string; reason: string; evidence?: string[]; required: 1 | 2 }): Proposal {
    const frozen = structuredClone(action);                                   // the caller cannot change it afterwards
    const t = this.now();
    const p: Proposal = { id: `PR-${++this.seq}`, action: frozen, hash: hashAction(frozen), requester: o.requester, reason: o.reason, evidence: o.evidence ?? [], required: o.required, approvals: [], state: 'pending', createdAt: t, expiresAt: t + (this.o.ttlMs ?? 24 * 3_600_000) };
    this.m.set(p.id, p); this.log('proposal.created', o.requester, p, { required: p.required, reason: p.reason }); return p;
  }
  get(id: string): Proposal { const p = this.m.get(id); if (!p) throw new Error(`Nonexistent proposal: ${id}`); this.expire(p); return p; }
  pending() { return [...this.m.values()].filter(p => { this.expire(p); return p.state === 'pending'; }); }
  private expire(p: Proposal) { if ((p.state === 'pending' || p.state === 'approved') && this.now() > p.expiresAt) { p.state = 'expired'; this.log('proposal.expired', 'system', p); } }

  /** `seenHash` is the hash of the action that the screen showed the approver: proof that they decided on the current content. */
  decide(id: string, approver: string, decision: 'approve' | 'reject', o: { seenHash: string; reason?: string }): Proposal {
    const p = this.get(id);
    if (p.state !== 'pending') throw new Error(`Proposal ${id} is not pending (${p.state})`);
    if (approver === p.requester) throw new Error('The requester cannot decide (separation of duties)');
    if (!this.o.canApprove(approver, p.action)) throw new Error('No authority to decide this action');
    if (o.seenHash !== p.hash) throw new Error('The content changed since you saw it: reopen the proposal');
    if (decision === 'reject') { p.state = 'rejected'; p.rejectionReason = o.reason; this.log('proposal.rejected', approver, p, { reason: o.reason }); return p; }
    if (p.approvals.some(a => a.by === approver)) throw new Error('This approver has already decided; the second approval must come from someone else');
    p.approvals.push({ by: approver, at: this.now() }); this.log('proposal.approved', approver, p, { total: p.approvals.length, required: p.required });
    if (p.approvals.length >= p.required) p.state = 'approved';
    return p;
  }

  async execute(id: string, executor: (a: Action) => Promise<unknown>): Promise<Proposal> {
    const p = this.get(id);
    if (p.state !== 'approved') throw new Error(`Proposal ${id} is not approved (${p.state})`);
    if (hashAction(p.action) !== p.hash) throw new Error('Action changed after approval: execution blocked');
    p.state = 'executed';                                                       // marks BEFORE executing: prevents double execution
    try { p.result = await executor(structuredClone(p.action)); this.log('proposal.executed', 'system', p); }
    catch (e) { p.state = 'failed'; p.error = (e as Error).message; this.log('proposal.failed', 'system', p, { error: p.error }); throw e; }
    return p;
  }
}
