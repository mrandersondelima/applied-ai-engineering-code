// src/hitl/confidence.ts
export interface Bands { auto: number; review: number }                      // >= auto: automatic; >= review: human review; below: escalate
export type Path = 'automatic' | 'review' | 'escalate';
export interface Sample { confidence: number; correct: boolean }

export function decideByConfidence(c: number, f: Bands): Path {
  if (f.auto < f.review) throw new Error('The automatic band must be greater than or equal to the review band');
  return c >= f.auto ? 'automatic' : c >= f.review ? 'review' : 'escalate';
}

/** Combines signals conservatively: the lowest one rules. */
export const conservativeConfidence = (signals: number[]) => signals.length ? Math.min(...signals) : 0;

/** The fraction of answers that agree with the most common one (after normalizing the text). */
export function consistency(answers: string[]): { answer: string | null; agreement: number } {
  if (!answers.length) return { answer: null, agreement: 0 };
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  const counts = new Map<string, number>();
  for (const r of answers) counts.set(norm(r), (counts.get(norm(r)) ?? 0) + 1);
  const [answer, qty] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return { answer, agreement: qty / answers.length };
}

/** Actual accuracy per confidence band: if the 0.8-1.0 band is right 70% of the time, the model is overconfident. */
export function calibration(samples: Sample[], bands = 5) {
  const bins = Array.from({ length: bands }, (_, i) => ({ from: i / bands, to: (i + 1) / bands, n: 0, hits: 0 }));
  for (const a of samples) { const i = Math.min(bands - 1, Math.floor(a.confidence * bands)); bins[i].n++; if (a.correct) bins[i].hits++; }
  return bins.map(b => ({ ...b, accuracy: b.n ? b.hits / b.n : null }));
}

/** Total cost per candidate threshold; assumes that human review fixes the error. */
export function chooseThreshold(samples: Sample[], errorCost: number, reviewCost: number, candidates = [0.5, 0.6, 0.7, 0.8, 0.85, 0.9, 0.95, 0.98]) {
  const table = candidates.map(threshold => {
    const auto = samples.filter(a => a.confidence >= threshold), errors = auto.filter(a => !a.correct).length, reviewed = samples.length - auto.length;
    return { threshold, automated: auto.length, errors, reviewed, totalCost: errors * errorCost + reviewed * reviewCost, automationRate: samples.length ? auto.length / samples.length : 0 };
  });
  const best = table.reduce((m, t) => t.totalCost < m.totalCost ? t : m);
  return { best, table };
}
