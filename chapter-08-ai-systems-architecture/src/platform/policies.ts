// src/platform/policies.ts
export type Classification = 'public' | 'internal' | 'confidential' | 'personal';
export interface PolicyContext { team: string; environment: 'dev' | 'staging' | 'prod'; classification: Classification; provider: string; model: string; tools: string[]; maxOutputTokens: number; region: string }
export interface Rule { id: string; description: string; effect: 'allow' | 'deny'; when: (c: PolicyContext) => boolean }
export interface PolicyDecision { allowed: boolean; reasons: string[]; version: string }

export class PolicyError extends Error { constructor(readonly decision: PolicyDecision) { super(`Blocked by policy: ${decision.reasons.join('; ')}`); this.name = 'PolicyError'; } }

export class PolicyEngine {
  constructor(private rules: Rule[], readonly version: string) {}
  /** "Deny" beats "allow"; with no allow rule at all, it denies (deny by default). */
  evaluate(c: PolicyContext): PolicyDecision {
    const denials = this.rules.filter(r => r.effect === 'deny' && r.when(c));
    if (denials.length) return { allowed: false, reasons: denials.map(r => `${r.id}: ${r.description}`), version: this.version };
    const allows = this.rules.filter(r => r.effect === 'allow' && r.when(c));
    if (!allows.length) return { allowed: false, reasons: ['No rule allows this operation (deny by default)'], version: this.version };
    return { allowed: true, reasons: allows.map(r => `${r.id}: ${r.description}`), version: this.version };
  }
}

const APPROVED_TOOLS = ['lookup_order', 'open_ticket', 'refund'];
export const STORE_RULES: Rule[] = [
  { id: 'N1', effect: 'deny', description: 'Personal data only goes to providers approved for personal data', when: c => c.classification === 'personal' && !['provider-a-us'].includes(c.provider) },
  { id: 'N2', effect: 'deny', description: 'Confidential data does not leave the permitted region', when: c => c.classification === 'confidential' && c.region !== 'us' },
  { id: 'N3', effect: 'deny', description: 'In production, only approved tools', when: c => c.environment === 'prod' && c.tools.some(f => !APPROVED_TOOLS.includes(f)) },
  { id: 'N4', effect: 'deny', description: 'A maximum of 2,000 output tokens per call', when: c => c.maxOutputTokens > 2000 },
  { id: 'P1', effect: 'allow', description: 'The support team uses the approved models', when: c => c.team === 'support' && ['small', 'medium', 'large'].includes(c.model) }
];

/** PEP: wraps an LLM and consults the engine before each call. The context is defined by whoever assembles the service, not by the model. */
import type { LLM } from '../kit/llm.js';
export function withPolicy(llm: LLM, engine: PolicyEngine, context: () => PolicyContext, onDecision?: (d: PolicyDecision, c: PolicyContext) => void): LLM {
  return { name: `policy(${llm.name})`, async chat(msgs, op) {
    const c = context(), d = engine.evaluate(c); onDecision?.(d, c);              // every decision can go to the audit trail
    if (!d.allowed) throw new PolicyError(d);
    return llm.chat(msgs, op);
  } };
}
