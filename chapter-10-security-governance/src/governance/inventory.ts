// src/governance/inventory.ts
import type { RiskTier } from './classification.js';

export type SystemState = 'proposed' | 'development' | 'production' | 'retired';
export interface AISystem {
  id: string; name: string; owner: string; purpose: string;
  model: string; origin: 'internal' | 'third_party';
  personalData: boolean; sensitiveData: boolean;
  tier: RiskTier; state: SystemState;
  lastReview: string; nextReview: string;      // ISO dates (yyyy-mm-dd)
  artifacts: string[];
}

export class Inventory {
  private items = new Map<string, AISystem>();
  add(s: AISystem) {
    if (this.items.has(s.id)) throw new Error(`System already registered: ${s.id}`);
    if (s.tier === 'prohibited' && s.state !== 'retired' && s.state !== 'proposed') throw new Error('A prohibited-tier system cannot be in development or production');
    this.items.set(s.id, s);
  }
  get(id: string) { const s = this.items.get(id); if (!s) throw new Error(`System does not exist: ${id}`); return s; }
  list() { return [...this.items.values()]; }
  /** Active systems whose review is overdue as of `today` (an ISO date). */
  overdueReviews(today: string) { return this.list().filter(s => s.state !== 'retired' && s.nextReview < today); }
  /** Systems in production with required artifacts missing. */
  productionWithGaps(pending: (s: AISystem) => string[] | 'not_approvable') {
    return this.list().filter(s => s.state === 'production').map(s => ({ id: s.id, pending: pending(s) })).filter(x => x.pending === 'not_approvable' || x.pending.length > 0);
  }
}
