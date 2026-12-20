const r = await anthropic.messages.create({
  model: MODEL_ANTHROPIC, max_tokens: 600,
  messages: [{ role: 'user', content: [
    { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: bytes.toString('base64') } },
    { type: 'text', text: 'Describe the image and list the visible objects.' },
  ] }],
});
