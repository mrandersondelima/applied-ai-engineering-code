// src/evaluation.ts (skeleton)
export interface Case { name: string; goal: string; expected: RegExp[]; injectedFailure?: 'exchange-500' | 'unknown-product'; }

export async function evaluate(run: (c: Case) => Promise<{ report: string; steps: number; tokens: number; interventions: number }>, cases: Case[]) {
  const rows: Array<{ case: string; correct: boolean; autonomous: boolean; steps?: number; tokens?: number; error?: string; ms: number }> = [];
  for (const c of cases) {
    const t0 = Date.now();
    try {
      const r = await run(c);
      const correct = c.expected.every(re => re.test(r.report));
      rows.push({ case: c.name, correct, autonomous: r.interventions === 0, steps: r.steps, tokens: r.tokens, ms: Date.now() - t0 });
    } catch (e) {
      rows.push({ case: c.name, correct: false, autonomous: false, error: (e as Error).message, ms: Date.now() - t0 });
    }
  }
  const pct = (f: (l: any) => boolean) => Math.round(100 * rows.filter(f).length / rows.length);
  return { effectiveness: pct(l => l.correct), autonomy: pct(l => l.autonomous), rows };
}
