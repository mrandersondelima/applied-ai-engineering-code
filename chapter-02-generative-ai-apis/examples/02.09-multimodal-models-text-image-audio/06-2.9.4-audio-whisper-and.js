const audio = await openai.audio.speech.create({
  model: 'gpt-4o-mini-tts', voice: 'alloy',   // check the current models and voices
  input: 'Your order has shipped and arrives tomorrow.',
});
await fs.promises.writeFile('warning.mp3', Buffer.from(await audio.arrayBuffer()));
