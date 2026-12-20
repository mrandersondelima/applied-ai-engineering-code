const Research = Annotation.Root({
  topic: Annotation<string>,
  findings: Annotation<string[]>({ reducer: (a, b) => a.concat(b), default: () => [] }),
  report: Annotation<string>
});

const g = new StateGraph(Research)
  .addNode('web', async s => ({ findings: [`web: ${s.topic}`] }))
  .addNode('docs', async s => ({ findings: [`docs: ${s.topic}`] }))
  .addNode('synthesis', async s => ({ report: s.findings.join(' | ') }))
  .addEdge(START, 'web').addEdge(START, 'docs')         // parallel
  .addEdge('web', 'synthesis').addEdge('docs', 'synthesis') // converge
  .addEdge('synthesis', END)
  .compile();
