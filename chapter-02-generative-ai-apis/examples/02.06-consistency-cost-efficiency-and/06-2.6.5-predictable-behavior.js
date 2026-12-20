const r = await openai.chat.completions.create({
  model: 'gpt-6-luna',
  messages: [
    { role: 'system', content: 'Extract the order data.' },
    { role: 'user', content: 'I want 3 blue size M T-shirts and 1 black cap for tomorrow.' },
  ],
  response_format: {
    type: 'json_schema',
    json_schema: {
      name: 'order', strict: true,
      schema: {
        type: 'object',
        properties: {
          items: { type: 'array', items: { type: 'object',
            properties: { product: { type: 'string' }, quantity: { type: 'integer' },
                          size: { type: ['string', 'null'] }, color: { type: ['string', 'null'] } },
            required: ['product', 'quantity', 'size', 'color'], additionalProperties: false } },
          delivery: { type: ['string', 'null'] },
        },
        required: ['items', 'delivery'], additionalProperties: false,
      },
    },
  },
});
const order = JSON.parse(r.choices[0].message.content);   // guaranteed by the schema (except refusals/cutoffs)
