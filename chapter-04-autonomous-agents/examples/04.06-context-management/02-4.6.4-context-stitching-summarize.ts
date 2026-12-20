export async function stitch(llm: LLM, msgs: Msg[], keep = 6): Promise<Msg[]> {
  const system = msgs.filter(m => m.role === 'system');
  const body = msgs.filter(m => m.role !== 'system');
  if (body.length <= keep + 2) return msgs;

  let cut = body.length - keep;
  while (cut < body.length && body[cut].role === 'tool') cut++;
  const old = body.slice(0, cut), recent = body.slice(cut);

  const r = await llm.chat([
    { role: 'system', content: 'Summarize the agent\'s work so far in short bullet points: GOAL; CONFIRMED FACTS (preserve exact numbers, IDs, and names); DECISIONS; ATTEMPTS THAT FAILED; PENDING ITEMS. Do not invent anything.' },
    { role: 'user', content: old.map(m => `[${m.role}] ${m.content}`).join('\n').slice(0, 20000) }
  ]);
  return [...system, { role: 'user', content: `Summary of the previous work:\n${r.content}` }, ...recent];
}
