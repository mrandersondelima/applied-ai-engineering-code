// src/operation/retrain.ts
export interface Signals { psi: number; accuracyDrop: number; newCorrections: number; daysSinceTraining: number }
export interface RetrainPolicy { psiMax: number; dropMax: number; correctionsMin: number; daysMax: number }
export const DEFAULT_POLICY: RetrainPolicy = { psiMax: 0.25, dropMax: 0.03, correctionsMin: 300, daysMax: 180 };

/** Decides whether it is worth starting a retraining cycle (which still has to pass the evaluation and the gate). */
export function shouldRetrain(s: Signals, p: RetrainPolicy = DEFAULT_POLICY) {
  const reasons: string[] = [];
  if (s.psi > p.psiMax) reasons.push(`PSI ${s.psi.toFixed(3)} above ${p.psiMax}`);
  if (s.accuracyDrop > p.dropMax) reasons.push(`Accuracy drop of ${(s.accuracyDrop * 100).toFixed(1)} points`);
  if (s.newCorrections >= p.correctionsMin) reasons.push(`${s.newCorrections} corrections accumulated`);
  if (s.daysSinceTraining >= p.daysMax) reasons.push(`${s.daysSinceTraining} days since the last training`);
  return { retrain: reasons.length > 0, reasons };
}
