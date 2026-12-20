// src/status/facts.ts
import type { Indicators } from './health.js';

export interface DeliveredItem { id: string; title: string; points: number; completedOn: string }
export interface Milestone { name: string; plannedDate: string; forecastDate: string; status: 'done' | 'on-track' | 'at-risk' | 'late' }
export interface DecisionRequest { id: string; question: string; options: string[]; decisionDeadline: string; impactIfLate: string; who: string }

export interface FactPack {
  project: string; period: { from: string; to: string }; indicators: Indicators;
  delivered: DeliveredItem[]; velocity: { current: number; historicalMedian: number };
  milestones: Milestone[]; next: { id: string; title: string; owner?: string }[];
  topRisks: { id: string; description: string; level: string; owner: string; mitigation: string }[];
  problems: { description: string; owner: string }[];
  decisionsRequested: DecisionRequest[];
  changesSinceLast: string[];
  forecastAssumptions: string;     // e.g.: "based on 6 sprints; scope +15%"
}

export function validatePack(p: FactPack): string[] {
  const errors: string[] = [];
  if (p.period.from > p.period.to) errors.push('Inverted period');
  for (const m of p.milestones) if (m.status === 'on-track' && m.forecastDate > m.plannedDate) errors.push(`Milestone "${m.name}" is "on track" but the forecast is past the planned date`);
  for (const e of p.delivered) if (e.completedOn < p.period.from || e.completedOn > p.period.to) errors.push(`Item ${e.id} outside the period`);
  for (const d of p.decisionsRequested) if (!d.who || !d.decisionDeadline) errors.push(`Request ${d.id} without a recipient or deadline`);
  if (p.topRisks.some(r => !r.owner)) errors.push('There is a risk without an owner');
  return errors;
}

export const totalDelivered = (p: FactPack) => p.delivered.reduce((s, i) => s + i.points, 0);
