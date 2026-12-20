// src/hitl/review-queue.ts
import type { Proposal } from './approval.js';

const WEIGHT: Record<number, number> = { 1: 10, 2: 30 };                                // dual approval weighs more
export function priority(p: Proposal, now: number, slaMs = 4 * 3_600_000): number {
  return (WEIGHT[p.required] ?? 10) + ((now - p.createdAt) / slaMs) * 20;               // aging: after one full SLA, it adds 20 points
}
export const sortQueue = (ps: Proposal[], now: number) => [...ps].sort((a, b) => priority(b, now) - priority(a, now));
