// src/evaluation/judge.ts
export type Verdict = 'A' | 'B' | 'tie';
export type Judge = (customerRequest: string, answerA: string, answerB: string) => Promise<Verdict>;
export interface PairResult { request: string; winner: 'candidate' | 'base' | 'tie'; inconsistent: boolean }

/** Compares two answers twice, swapping the order. If the judge changes sides when swapped, it is position bias: it counts as a tie. */
export async function compareWithSwap(judge: Judge, request: string, base: string, candidate: string): Promise<PairResult> {
  const v1 = await judge(request, base, candidate);      // base is A
  const v2 = await judge(request, candidate, base);      // candidate is A
  const g1 = v1 === 'A' ? 'base' : v1 === 'B' ? 'candidate' : 'tie';
  const g2 = v2 === 'A' ? 'candidate' : v2 === 'B' ? 'base' : 'tie';
  return g1 === g2 ? { request, winner: g1, inconsistent: false } : { request, winner: 'tie', inconsistent: true };
}

/** The candidate's win rate, counting a tie as half a win. */
export function winRate(rs: PairResult[]) {
  const n = rs.length;
  if (n === 0) throw new Error('No comparisons');
  const w = rs.filter(r => r.winner === 'candidate').length, t = rs.filter(r => r.winner === 'tie').length;
  return { rate: (w + 0.5 * t) / n, wins: w, ties: t, losses: n - w - t, inconsistent: rs.filter(r => r.inconsistent).length / n };
}

export const JUDGE_RUBRIC = `You evaluate customer-service answers from Store Plus.
Criteria: friendly and direct tone; does not invent policies, delivery dates, or prices; answers what was asked; is concise.
You will receive the customer's request and two answers (A and B). Choose the better one.
Answer only with JSON: {"best": "A" | "B" | "tie", "reason": "one sentence"}.`;
