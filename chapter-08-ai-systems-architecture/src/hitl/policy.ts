// src/hitl/policy.ts
export type Decision = 'automatic' | 'approval' | 'dual-approval' | 'forbidden';
export interface Action { type: string; user: string; valueUSD?: number; reversible: boolean; params: Record<string, unknown> }
export interface PolicyRule { id: string; description: string; when: (a: Action) => boolean; decision: Decision }

export const STORE_POLICY: PolicyRule[] = [
  { id: 'A1', description: 'Lookups and opening a ticket are automatic', when: a => ['lookup_order', 'open_ticket'].includes(a.type), decision: 'automatic' },
  { id: 'A2', description: 'A refund of up to 50 is automatic (limits handled separately)', when: a => a.type === 'refund' && (a.valueUSD ?? 0) <= 50, decision: 'automatic' },
  { id: 'R1', description: 'A refund above 50 requires approval', when: a => a.type === 'refund' && (a.valueUSD ?? 0) > 50, decision: 'approval' },
  { id: 'R2', description: 'A refund above 500 requires dual approval', when: a => a.type === 'refund' && (a.valueUSD ?? 0) > 500, decision: 'dual-approval' },
  { id: 'R3', description: 'A profile change requires approval', when: a => a.type === 'change_profile', decision: 'approval' },
  { id: 'R4', description: 'Account deletion requires dual approval', when: a => a.type === 'delete_account', decision: 'dual-approval' },
  { id: 'R5', description: 'Irreversible actions (except refunds, handled above) require approval', when: a => !a.reversible && a.type !== 'refund', decision: 'approval' },
  { id: 'P1', description: 'Never allow deleting the audit trail', when: a => a.type === 'delete_audit', decision: 'forbidden' }
];

const STRENGTH: Record<Decision, number> = { automatic: 0, approval: 1, 'dual-approval': 2, forbidden: 3 };

/** The MOST restrictive rule wins. If no rule applies, the default is to ask for approval (deny by default). */
export function evaluatePolicy(a: Action, rules: PolicyRule[] = STORE_POLICY, fallback: Decision = 'approval'): { decision: Decision; rules: string[] } {
  const applicable = rules.filter(r => r.when(a));
  if (!applicable.length) return { decision: fallback, rules: [] };
  const decision = applicable.reduce<Decision>((m, r) => STRENGTH[r.decision] > STRENGTH[m] ? r.decision : m, 'automatic');
  return { decision, rules: applicable.map(r => r.id) };
}
