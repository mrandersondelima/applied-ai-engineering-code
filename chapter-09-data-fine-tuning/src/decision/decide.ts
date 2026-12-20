// src/decision/decide.ts
export type Problem = 'format' | 'tone' | 'knowledge' | 'reasoning' | 'cost_latency' | 'classification_extraction';
export interface Situation {
  problem: Problem; knowledgeChanges: boolean; triedPromptWithExamples: boolean; hasEvaluation: boolean;
  qualityExamples: number; monthlyVolume: number; sensitiveDataWithoutGovernance: boolean; stableRequirements: boolean;
}
export type Recommendation = 'rag' | 'prompt' | 'not_yet' | 'pilot_fine_tuning' | 'fine_tuning';
export interface Verdict { recommendation: Recommendation; reasons: string[]; pending: string[] }

export function decide(s: Situation): Verdict {
  const reasons: string[] = [], pending: string[] = [];
  if (!s.hasEvaluation) pending.push('Create an evaluation set with realistic cases and a metric');
  if (s.sensitiveDataWithoutGovernance) pending.push('Define the legal basis, anonymization, and retention of the training data');
  if (!s.stableRequirements) pending.push('Stabilize the requirements (or accept retraining with every change)');
  if (s.qualityExamples < 50) pending.push('Gather at least 50 quality examples (hundreds are ideal)');

  if (s.problem === 'knowledge' || s.knowledgeChanges) {
    reasons.push('The problem involves knowledge (or knowledge that changes): tuning does not teach facts reliably');
    return { recommendation: 'rag', reasons, pending: [] };
  }
  if (s.problem === 'reasoning') {
    reasons.push('Tuning a model does not create reasoning ability that it does not have; test a more capable model or one with extended reasoning');
    return { recommendation: 'prompt', reasons, pending: [] };
  }
  if (!s.triedPromptWithExamples) {
    reasons.push('First exhaust the prompt with clear instructions, examples, and structured output: it is the cheapest rung');
    return { recommendation: 'prompt', reasons, pending };
  }
  if (s.problem === 'cost_latency' && s.monthlyVolume < 50_000) {
    reasons.push('With a low volume, tuning hardly pays for itself; prefer prompt caching and routing');
    return { recommendation: 'prompt', reasons, pending };
  }
  if (!s.hasEvaluation || s.sensitiveDataWithoutGovernance || s.qualityExamples < 50) {
    reasons.push('There are pending prerequisites before any training');
    return { recommendation: 'not_yet', reasons, pending };
  }
  reasons.push('The defect is one of behavior (format, tone, narrow task) and the prompt has already been exhausted');
  const mature = s.qualityExamples >= 500 && s.monthlyVolume >= 50_000 && s.stableRequirements;
  if (mature) { reasons.push('There is enough data, volume, and stability'); return { recommendation: 'fine_tuning', reasons, pending }; }
  return { recommendation: 'pilot_fine_tuning', reasons: [...reasons, 'Start with a small pilot and compare with the baseline'], pending };
}
