// packages/core/src/rag/evaluation.ts
export function recallAtK(positions: (number | null)[], k: number): number {
  if (positions.length === 0) throw new Error('No cases');
  return positions.filter(p => p !== null && p <= k).length / positions.length;
}
export function mrr(positions: (number | null)[]): number {
  if (positions.length === 0) throw new Error('No cases');
  return positions.reduce<number>((s, p) => s + (p === null ? 0 : 1 / p), 0) / positions.length;
}

export interface GoldenCase { question: string; expectedTitle?: string; keywords?: string[]; unanswerable?: boolean }

export interface QualityReport {
  cases: number; recall3: number | null; mrr: number | null;
  correctAbstention: number | null;    // of the unanswerable questions, how many the system abstained on
  answerWithKeywords: number | null;   // of the answerable ones, how many contain all the keywords
}

export async function evaluate(
  cases: GoldenCase[],
  run: (question: string) => Promise<{ retrievedTitles: string[]; answer: { text: string; abstained: boolean } }>
): Promise<QualityReport> {
  const positions: (number | null)[] = [];
  let unanswerable = 0, unanswerableOk = 0, withKeywords = 0, withKeywordsOk = 0;
  for (const c of cases) {
    const r = await run(c.question);
    if (c.unanswerable) { unanswerable++; if (r.answer.abstained) unanswerableOk++; continue; }
    const i = c.expectedTitle ? r.retrievedTitles.indexOf(c.expectedTitle) : -1;
    positions.push(i < 0 ? null : i + 1);
    if (c.keywords?.length) {
      withKeywords++;
      const t = r.answer.text.toLowerCase();
      if (!r.answer.abstained && c.keywords.every(p => t.includes(p.toLowerCase()))) withKeywordsOk++;
    }
  }
  return {
    cases: cases.length,
    recall3: positions.length ? recallAtK(positions, 3) : null,
    mrr: positions.length ? mrr(positions) : null,
    correctAbstention: unanswerable ? unanswerableOk / unanswerable : null,
    answerWithKeywords: withKeywords ? withKeywordsOk / withKeywords : null
  };
}
