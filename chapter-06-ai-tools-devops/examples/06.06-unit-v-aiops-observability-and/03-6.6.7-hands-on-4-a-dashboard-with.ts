export async function explainAnomaly(llm: LLM, ctx: { metric: string; score: number; correlations: unknown; recentDeploys: string[] }) {
  const r = await llm.chat([
    { role: 'system', content: 'You are an SRE. Explain the anomaly in up to 5 sentences using ONLY the data. List hypotheses ordered by plausibility and what to check for each. If data is missing, say so.' },
    { role: 'user', content: JSON.stringify(ctx) }
  ]);
  return r.content;
}
