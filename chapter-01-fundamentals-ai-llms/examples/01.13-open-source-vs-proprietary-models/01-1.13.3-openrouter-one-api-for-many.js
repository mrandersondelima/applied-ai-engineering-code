import OpenAI from 'openai';

const client = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

async function ask(model, question) {
  const r = await client.chat.completions.create({
    model: model,
    messages: [{ role: 'user', content: question }],
  });
  return r.choices[0].message.content;
}

// Same question, different models (check the current names in the site's catalog)
const models = ['openai/gpt-6-luna', 'anthropic/claude-haiku-4.5', 'meta-llama/llama-3.1-8b-instruct'];
for (const m of models) {
  console.log(`--- ${m}\n`, await ask(m, 'Explain closures in 2 sentences.'));
}
