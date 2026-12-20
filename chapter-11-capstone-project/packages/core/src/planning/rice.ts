// packages/core/src/planning/rice.ts
export interface Feature { name: string; reach: number; impact: number; confidence: number; effort: number }

export function rice(f: Feature): number {
  if (f.effort <= 0) throw new Error('Effort must be positive');
  if (f.confidence < 0 || f.confidence > 1) throw new Error('Confidence must be between 0 and 1');
  return (f.reach * f.impact * f.confidence) / f.effort;
}

export function sortByRice(fs: Feature[]): { name: string; score: number }[] {
  return fs.map(f => ({ name: f.name, score: rice(f) })).sort((a, b) => b.score - a.score);
}
