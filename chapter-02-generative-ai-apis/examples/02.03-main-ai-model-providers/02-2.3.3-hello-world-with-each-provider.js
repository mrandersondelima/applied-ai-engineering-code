import Anthropic from '@anthropic-ai/sdk';

const MODEL = 'claude-haiku-4-5';     // check the current name
const anthropic = new Anthropic();               // reads ANTHROPIC_API_KEY

const msg = await anthropic.messages.create({
  model: MODEL,
  max_tokens: 500,                               // REQUIRED on Anthropic
  system: 'You answer concisely.',   // system is a separate field
  messages: [{ role: 'user', content: 'What is a token?' }],
});
console.log(msg.content[0].text);
console.log(msg.usage);   // { input_tokens, output_tokens }
