async function writeWithReview(request, rounds = 2) {
  let draft = (await generate('openai', { model: M, system: 'You are a technical writer.', prompt: request })).text;
  for (let i = 0; i < rounds; i++) {
    const critique = (await generate('openai', {
      model: M, temperature: 0,
      system: 'You are a rigorous reviewer. List objective problems (facts, clarity, structure). If there are none, answer only "OK".',
      prompt: draft })).text;
    if (critique.trim() === 'OK') break;
    draft = (await generate('openai', {
      model: M, system: 'Rewrite the text fixing the listed problems, without cutting correct content.',
      prompt: `Text:\n${draft}\n\nProblems:\n${critique}` })).text;
  }
  return draft;
}
