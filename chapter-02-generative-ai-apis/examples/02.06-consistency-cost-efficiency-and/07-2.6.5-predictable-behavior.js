const r = await anthropic.messages.create({
  model: MODEL_ANTHROPIC, max_tokens: 500,
  tools: [{ name: 'register_order', description: 'Registers the items of the order',
    input_schema: { type: 'object', properties: { items: { type: 'array', items: { type: 'object',
      properties: { product: { type: 'string' }, quantity: { type: 'integer' } },
      required: ['product', 'quantity'] } } }, required: ['items'] } }],
  tool_choice: { type: 'tool', name: 'register_order' },
  messages: [{ role: 'user', content: 'I want 3 T-shirts and 1 cap.' }],
});
const order = r.content.find(b => b.type === 'tool_use').input;
