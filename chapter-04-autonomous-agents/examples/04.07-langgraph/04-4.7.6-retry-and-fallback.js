const FlowState = Annotation.Root({
  input: Annotation<string>,
  output: Annotation<string | null>({ reducer: (_a, n) => n, default: () => null }),
  error: Annotation<string | null>({ reducer: (_a, n) => n, default: () => null }),
  attempts: Annotation<number>({ reducer: (_a, n) => n, default: () => 0 })
});

const g = (primary: LLM, backup: LLM) => new StateGraph(FlowState)
  .addNode('primary', async s => {
    try { return { output: (await primary.chat([{ role: 'user', content: s.input }])).content, error: null }; }
    catch (e) { return { error: (e as Error).message, attempts: s.attempts + 1 }; }
  })
  .addNode('backup', async s => {
    try { return { output: (await backup.chat([{ role: 'user', content: s.input }])).content, error: null }; }
    catch (e) { return { error: (e as Error).message }; }
  })
  .addNode('safe-answer', async () => ({ output: 'I could not answer right now. Your request was recorded for review.' }))
  .addEdge(START, 'primary')
  .addConditionalEdges('primary', s => !s.error ? END : s.attempts < 2 ? 'primary' : 'backup', ['primary', 'backup', END])
  .addConditionalEdges('backup', s => (s.error ? 'safe-answer' : END), ['safe-answer', END])
  .addEdge('safe-answer', END)
  .compile();
