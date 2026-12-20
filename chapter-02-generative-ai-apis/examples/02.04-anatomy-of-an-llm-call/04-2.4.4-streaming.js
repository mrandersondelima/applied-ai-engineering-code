app.get('/chat', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  const stream = await openai.chat.completions.create({
    model: MODEL, stream: true,
    messages: [{ role: 'user', content: String(req.query.q ?? '') }],
  });
  for await (const p of stream) {
    const t = p.choices[0]?.delta?.content;
    if (t) res.write(`data: ${JSON.stringify(t)}\n\n`);
  }
  res.write('data: [DONE]\n\n');
  res.end();
});
