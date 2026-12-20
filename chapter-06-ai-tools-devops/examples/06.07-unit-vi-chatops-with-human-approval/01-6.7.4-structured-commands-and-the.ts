export async function parseNL(llm: LLM, sentence: string): Promise<CommandT | { doubt: string }> {
  const r = await llm.chat([
    { role: 'system', content: 'Convert the request into ONE JSON command with an "action" field (deploy|scale|rollback|investigate) and the schema fields. If the app, environment, version, or number is missing, answer {"doubt":"what is missing"}. Do not invent values. JSON only.' },
    { role: 'user', content: sentence }
  ]);
  const j = JSON.parse(r.content.match(/\{[\s\S]*\}/)?.[0] ?? '{}');
  if (j.doubt) return { doubt: String(j.doubt) };
  return Command.parse(j);                                       // throws an error if the model gets the format wrong
}
