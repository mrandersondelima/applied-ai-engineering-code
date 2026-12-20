const stream = await openai.chat.completions.create({
  model: MODEL, stream: true,
  messages: [{ role: 'user', content: 'Count to 10 slowly, with one sentence per number.' }],
});
for await (const piece of stream) {
  process.stdout.write(piece.choices[0]?.delta?.content ?? '');
}
