let active = reception;
const transferTo = {
  name: 'transfer-to', description: 'Transfers the service to another specialist (billing or technical), with a summary of the case.',
  args: z.object({ to: z.enum(['billing', 'technical']), summary: z.string().min(10) }),
  run: async ({ to, summary }: any) => { active = map[to]; pending = summary; return `Transferred to ${to}.`; }
};
// the outer loop, after each answer, checks whether `active` changed and starts the new agent with `pending` as context
