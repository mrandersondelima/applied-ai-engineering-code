// Anthropic: cache of a large document reused across many questions
const r = await anthropic.messages.create({
  model: MODEL_ANTHROPIC, max_tokens: 400,
  system: [
    { type: 'text', text: 'Answer based on the manual below.' },
    { type: 'text', text: hugeManual, cache_control: { type: 'ephemeral' } },   // <- marks the end of the prefix
  ],
  messages: [{ role: 'user', content: question }],
});
console.log(r.usage);   // cache_creation_input_tokens, cache_read_input_tokens
