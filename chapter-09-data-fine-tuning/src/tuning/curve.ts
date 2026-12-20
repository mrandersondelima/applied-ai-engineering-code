// src/tuning/curve.ts
export interface CurvePoint { step: number; trainLoss?: number; validLoss?: number }

/** Reads a results CSV with the columns step, train_loss, and valid_loss (names as in the provider's results file; adjust if needed). */
export function readResultsCSV(text: string): CurvePoint[] {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const cols = header.split(',');
  const num = (c: string[], name: string) => { const i = cols.indexOf(name); const v = i >= 0 ? c[i] : ''; return v === undefined || v === '' ? undefined : Number(v); };
  return lines.filter(l => l.trim()).map(l => { const c = l.split(','); return { step: Number(num(c, 'step')), trainLoss: num(c, 'train_loss'), validLoss: num(c, 'valid_loss') }; });
}

/** Index of the best validation measurement and whether training should have stopped (no improvement for `patience` consecutive measurements). */
export function bestPoint(valid: number[], patience = 2): { best: number; stoppedAt: number | null } {
  if (valid.length === 0) throw new Error('No validation measurements');
  let best = 0, withoutImprovement = 0;
  for (let i = 1; i < valid.length; i++) {
    if (valid[i] < valid[best]) { best = i; withoutImprovement = 0; }
    else if (++withoutImprovement >= patience) return { best, stoppedAt: i };
  }
  return { best, stoppedAt: null };
}

/** Difference between validation and training at the final point: a large increase suggests overfitting. */
export const generalizationGap = (train: number, valid: number) => valid - train;
