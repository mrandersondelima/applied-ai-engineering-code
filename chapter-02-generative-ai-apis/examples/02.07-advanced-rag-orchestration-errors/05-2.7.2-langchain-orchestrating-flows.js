import { RunnableLambda, RunnablePassthrough, RunnableSequence } from '@langchain/core/runnables';

const retrieve = RunnableLambda.from(async question => {
  const chunks = await searchChunks(question);         // your function: SQL/pgvector from Chapter 1
  return chunks.map((t, i) => `[${i + 1}] ${t.content}`).join('\n\n');
});

const ragPrompt = ChatPromptTemplate.fromMessages([
  ['system', 'Answer only with the context. Cite [n]. If there is no answer, say "I did not find it".'],
  ['human', 'Context:\n{context}\n\nQuestion: {question}'],
]);

const rag = RunnableSequence.from([
  { context: retrieve, question: new RunnablePassthrough() },
  ragPrompt, model, new StringOutputParser(),
]);

console.log(await rag.invoke('What is the refund deadline?'));
