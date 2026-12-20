// src/hitl/tool-with-approval.ts
import type { Tool, ToolContext } from '../agents/tools.js';
import { evaluatePolicy, type Action } from './policy.js';
import type { ApprovalGate } from './approval.js';

/**
 * Note: the `write:<name>` permission in the agent's context only means "can PROPOSE".
 * The real execution happens through the `executor` that the SYSTEM passes to the gate, after approval, and not through the agent.
 */
export function withApproval<A>(f: Tool<A, unknown>, o: {
  gate: ApprovalGate; toAction: (args: A, ctx: ToolContext) => Action; reason: (args: A) => string; evidence?: (args: A) => string[];
}): Tool<A, unknown> {
  return { ...f, async run(args, ctx) {
    const action = o.toAction(args, ctx);
    const { decision, rules } = evaluatePolicy(action);
    if (decision === 'forbidden') throw new Error('Action not allowed by the policy');
    if (decision === 'automatic') return f.run(args, ctx);
    const p = o.gate.propose(action, { requester: `agent:${ctx.user}`, reason: o.reason(args), evidence: o.evidence?.(args), required: decision === 'dual-approval' ? 2 : 1 });
    return { pending: true, proposalId: p.id, rules, message: 'The request was sent for approval by a support agent. The customer will be notified of the result.' };
  } };
}

/** Executor that the system uses AFTER approval. Recreates the context with the write permission granted by the approval. */
export const executorFor = <A>(f: Tool<A, unknown>) => (a: Action) =>
  f.run(a.params as A, { user: a.user, permissions: new Set([`write:${f.name}`]) });
