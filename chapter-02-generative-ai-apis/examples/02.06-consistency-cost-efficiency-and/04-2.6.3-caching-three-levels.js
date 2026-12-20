const inputs = [];     // { vector, response }  (in production: pgvector/Redis)

async function withSemanticCache(question, answer, threshold = 0.92) {
  const vector = (await openai.embeddings.create({
    model: 'text-embedding-3-small', input: question })).data[0].embedding;

  let best = { score: 0 };
  for (const e of inputs) {
    const score = cosine(vector, e.vector);        // function from Chapter 1, section 1.2
    if (score > best.score) best = { score, ...e };
  }
  if (best.score >= threshold) return { response: best.response, cache: true };

  const response = await answer(question);
  inputs.push({ vector, response });
  return { response, cache: false };
}
