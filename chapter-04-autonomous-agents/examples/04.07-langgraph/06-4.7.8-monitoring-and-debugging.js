test('ReAct graph finishes with a fake LLM', async () => {
  const llm = new FakeLlm([
    { toolCalls: [{ id: 'a', name: 'add', args: { a: 2, b: 3 } }] },
    m => ({ content: `Result: ${m.at(-1)!.content}` })
  ]);
  const output = await buildAgent(llm, tools).invoke({ msgs: [{ role: 'user', content: '2+3?' }] });
  assert.equal(output.msgs.at(-1)!.content, 'Result: 5');
});
