export async function choosePlaybook(llm: LLM, pbs: { id: string; alert: string; when: string }[], diag: string): Promise<string | null> {
  const r = await llm.chat([
    { role: 'system', content: `Choose the playbook that best applies to the diagnosis, or "none". Options:\n${pbs.map(p => `- ${p.id}: ${p.when}`).join('\n')}\nAnswer only with the ID or "none". When in doubt, "none".` },
    { role: 'user', content: diag }
  ]);
  const id = r.content.trim().replace(/[`"']/g, '');
  return pbs.some(p => p.id === id) ? id : null;               // anything outside the list becomes "none"
}
