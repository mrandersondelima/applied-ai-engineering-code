// src/rag/evaluation.ts
export interface RetrievalCase { question: string; relevant: string[] }          // document ids (docId)

export const recallAtK = (ranking: string[], relevant: string[], k: number) =>
  relevant.length ? relevant.filter(r => ranking.slice(0, k).includes(r)).length / relevant.length : 0;
export const reciprocalRank = (ranking: string[], relevant: string[]) => { const i = ranking.findIndex(id => relevant.includes(id)); return i < 0 ? 0 : 1 / (i + 1); };

/** `search` returns docIds (without repetitions) in order of relevance. */
export async function evaluateRetrieval(cases: RetrievalCase[], search: (q: string) => Promise<string[]>, k = 4) {
  let rec = 0, mrr = 0; const failures: string[] = [];
  for (const c of cases) {
    const rank = await search(c.question);
    const r = recallAtK(rank, c.relevant, k); rec += r; mrr += reciprocalRank(rank, c.relevant);
    if (r < 1) failures.push(c.question);
  }
  return { recallAtK: rec / cases.length, mrr: mrr / cases.length, failures };
}
