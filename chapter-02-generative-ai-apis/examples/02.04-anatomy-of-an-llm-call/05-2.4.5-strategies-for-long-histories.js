async function compress(history, limit = 20) {
  if (history.length <= limit) return history;
  const [system, ...rest] = history;
  const old = rest.slice(0, -10);
  const recent = rest.slice(-10);
  const r = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: 'Summarize the conversation in up to 150 words, preserving facts, decisions, and preferences.' },
      { role: 'user', content: old.map(m => `${m.role}: ${m.content}`).join('\n') },
    ],
  });
  return [system, { role: 'system', content: `Previous summary: ${r.choices[0].message.content}` }, ...recent];
}
