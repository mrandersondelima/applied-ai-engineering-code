const Support = Annotation.Root({
  question: Annotation<string>,
  category: Annotation<'billing' | 'technical' | 'general'>,
  answer: Annotation<string>
});

const classify = (llm: LLM) => async (s: typeof Support.State) => {
  const r = await llm.chat([
    { role: 'system', content: 'Classify the question in ONE word: billing, technical, or general.' },
    { role: 'user', content: s.question }
  ]);
  const c = r.content.trim().toLowerCase();
  return { category: (['billing', 'technical'].includes(c) ? c : 'general') as any };   // always fall back to a valid value
};

const supportGraph = (llm: LLM) => new StateGraph(Support)
  .addNode('classify', classify(llm))
  .addNode('billing', async s => ({ answer: `[billing] ${s.question}` }))
  .addNode('technical', async s => ({ answer: `[technical] ${s.question}` }))
  .addNode('general', async s => ({ answer: `[general] ${s.question}` }))
  .addEdge(START, 'classify')
  .addConditionalEdges('classify', s => s.category, ['billing', 'technical', 'general'])
  .addEdge('billing', END).addEdge('technical', END).addEdge('general', END)
  .compile();
