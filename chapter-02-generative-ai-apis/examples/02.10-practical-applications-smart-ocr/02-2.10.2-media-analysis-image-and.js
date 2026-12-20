const CatalogSchema = {
  type: 'object', additionalProperties: false,
  required: ['approved', 'rejection_reason', 'category', 'colors', 'suggested_title', 'alt_text'],
  properties: {
    approved: { type: 'boolean' },
    rejection_reason: { type: ['string', 'null'] },
    category: { type: 'string', enum: ['clothing', 'footwear', 'electronics', 'home', 'other'] },
    colors: { type: 'array', items: { type: 'string' } },
    suggested_title: { type: 'string' },
    alt_text: { type: 'string' },
  },
};
// call: same as readReceipt, changing the system prompt, schema, and question.
