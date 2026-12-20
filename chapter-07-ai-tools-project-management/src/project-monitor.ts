// src/project-monitor.ts
import { velocitySignal, scopeSignal, agingSignal, type Signal } from './signals.js';
import { overdueRisks, type RiskT } from './risks.js';

export interface ProjectState { velocities: number[]; currentVelocity: number; basePoints: number; currentPoints: number; inProgress: { id: string; title: string; daysInProgress: number; blocked: boolean }[]; p85Cycle: number; risks: RiskT[]; wipLimit: number }

export function runMonitor(e: ProjectState, today = new Date().toISOString().slice(0, 10)): Signal[] {
  const s: Signal[] = [];
  const v = velocitySignal(e.velocities, e.currentVelocity); if (v) s.push({ ...v, relatedRisk: 'schedule' });
  const c = scopeSignal(e.basePoints, e.currentPoints); if (c) s.push({ ...c, relatedRisk: 'scope' });
  s.push(...agingSignal(e.inProgress, e.p85Cycle));
  if (e.inProgress.length > e.wipLimit) s.push({ id: 'wip-high', severity: 'attention', title: 'Work in progress above the limit', evidence: { wip: e.inProgress.length, limit: e.wipLimit } });
  for (const r of overdueRisks(e.risks, today)) s.push({ id: `review-${r.id}`, severity: 'info', title: `Review of risk ${r.id} is overdue`, evidence: { nextReview: r.nextReview, owner: r.owner }, relatedRisk: r.id });
  return s.sort((a, b) => order[b.severity] - order[a.severity]);
}
const order = { info: 0, attention: 1, alert: 2 } as const;
