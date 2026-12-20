export async function draftPostmortem(llm: LLM, data: { title: string; severity: string; timeline: Event[]; metrics: ReturnType<typeof incidentMetrics>; runbooksUsed: string[] }) {
  const r = await llm.chat([
    { role: 'system', content: 'You write blameless post-mortems in English. Use the template provided. Use ONLY the data. Do not invent times, numbers, causes, or names. Where data is missing, write "[GAP: ...]". Describe roles, not people. Do not assign blame.' },
    { role: 'user', content: `Template:\n${TEMPLATE}\n\nDATA:\n${JSON.stringify(data, null, 1)}` }
  ]);
  const inventedTimes = [...r.content.matchAll(/\b(\d{2}:\d{2})\b/g)].map(m => m[1]).filter(h => !JSON.stringify(data).includes(h));
  return { draft: r.content, alerts: inventedTimes.length ? [`Times that are not in the data: ${[...new Set(inventedTimes)].join(', ')}`] : [] };
}
declare const TEMPLATE: string;
