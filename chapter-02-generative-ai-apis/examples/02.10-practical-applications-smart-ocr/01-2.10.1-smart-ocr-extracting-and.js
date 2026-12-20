// Anthropic with a PDF
const pdf = (await fs.readFile('invoice.pdf')).toString('base64');
const r = await anthropic.messages.create({
  model: MODEL_ANTHROPIC, max_tokens: 1500,
  messages: [{ role: 'user', content: [
    { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdf } },
    { type: 'text', text: 'Extract the vendor, invoice number, due date, and total as JSON.' },
  ] }],
});
