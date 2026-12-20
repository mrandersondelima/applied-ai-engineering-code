// src/security/tools.ts
// Tool policy enforced in CODE, outside the model.
export interface ToolCall { tool: string; args: Record<string, unknown> }
export interface ToolPolicy {
  allowed: boolean;
  requiresConfirmation: boolean;
  validate?: (args: Record<string, unknown>) => string | null; // returns a refusal reason or null
}

export const POLICIES: Record<string, ToolPolicy> = {
  lookup_order: { allowed: true, requiresConfirmation: false, validate: a => (typeof a.orderId === 'string' && /^[A-Z0-9-]{4,20}$/.test(a.orderId) ? null : 'invalid orderId') },
  refund: {
    allowed: true, requiresConfirmation: true,
    validate: a => (typeof a.amount === 'number' && a.amount > 0 && a.amount <= 200 ? null : 'amount outside the automatic limit of 200')
  },
  send_email: {
    allowed: true, requiresConfirmation: true,
    validate: a => (typeof a.to === 'string' && a.to.endsWith('@storeplus.example') ? null : 'external recipient not allowed')
  }
};

export type Decision = { action: 'execute' } | { action: 'ask_confirmation'; summary: string } | { action: 'refuse'; reason: string };

export function decide(c: ToolCall, policies = POLICIES): Decision {
  const p = policies[c.tool];
  if (!p || !p.allowed) return { action: 'refuse', reason: `Tool not allowed: ${c.tool}` };
  const error = p.validate?.(c.args) ?? null;
  if (error) return { action: 'refuse', reason: error };
  if (p.requiresConfirmation) return { action: 'ask_confirmation', summary: `${c.tool}(${JSON.stringify(c.args)})` };
  return { action: 'execute' };
}
