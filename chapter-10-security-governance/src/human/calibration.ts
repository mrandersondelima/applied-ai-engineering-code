// src/human/calibration.ts
export interface Prediction { confidence: number; correct: boolean }

/** Expected calibration error with `bins` bins of equal width in [0, 1]. */
export function calibrationError(ps: Prediction[], bins = 10): number {
  if (ps.length === 0) throw new Error('No predictions');
  const sum = new Array<number>(bins).fill(0), hits = new Array<number>(bins).fill(0), count = new Array<number>(bins).fill(0);
  for (const p of ps) {
    if (p.confidence < 0 || p.confidence > 1) throw new Error('Confidence must be between 0 and 1');
    const f = Math.min(bins - 1, Math.floor(p.confidence * bins));
    sum[f] += p.confidence; hits[f] += p.correct ? 1 : 0; count[f]++;
  }
  let ece = 0;
  for (let f = 0; f < bins; f++) if (count[f] > 0) ece += (count[f] / ps.length) * Math.abs(sum[f] / count[f] - hits[f] / count[f]);
  return ece;
}
// calibrationError([{0.9,true},{0.9,true},{0.9,false},{0.6,true},{0.6,false}], 2) = 0.18
