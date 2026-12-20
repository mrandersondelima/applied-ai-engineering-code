export const GAPS = ['errors', 'permissions', 'data-privacy', 'performance', 'integrations', 'accessibility', 'observability', 'deployment'] as const;

export async function analyzeGaps(llm: LLM, ex: ExtractionT) {
  const summary = ex.epics.flatMap(e => e.stories.map(h => `- ${h.title}: ${h.criteria.map(c => c.title).join('; ')}`)).join('\n');
  const r = await askJSON(llm, z.object({ gaps: z.array(z.object({ category: z.enum(GAPS), covered: z.boolean(), question: z.string() })) }), [
    { role: 'system', content: `For each category (${GAPS.join(', ')}), say whether the stories below cover it and, if not, write ONE objective question for the requester. Answer JSON {"gaps":[{"category","covered","question"}]}.` },
    { role: 'user', content: summary }
  ]);
  return r.gaps.filter(l => !l.covered);
}
