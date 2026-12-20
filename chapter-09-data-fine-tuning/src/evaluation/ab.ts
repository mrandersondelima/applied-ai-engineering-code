// src/evaluation/ab.ts
import { createHash } from 'node:crypto';

/** Stable assignment: the same identifier always lands in the same group. `candidatePercent` between 0 and 100. */
export function userGroup(userId: string, experiment: string, candidatePercent: number): 'candidate' | 'base' {
  const h = createHash('sha256').update(`${experiment}:${userId}`).digest();
  const x = h.readUInt32BE(0) / 0x1_0000_0000;      // uniform in [0, 1)
  return x * 100 < candidatePercent ? 'candidate' : 'base';
}

/** Chi-square statistic (1 degree of freedom) for the observed proportion against the planned one. Above 3.84 (5%) indicates a suspicious split; for SRM detection, much stricter thresholds are usually used. */
export function chiSquareSplit(nBase: number, nCand: number, plannedCandidateShare: number): number {
  const n = nBase + nCand, eC = n * plannedCandidateShare, eB = n * (1 - plannedCandidateShare);
  return (nCand - eC) ** 2 / eC + (nBase - eB) ** 2 / eB;
}
