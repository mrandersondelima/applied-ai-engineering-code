import 'dotenv/config';
import OpenAI from 'openai';

const MODEL = 'gpt-6-luna';           // check the current name in the documentation
const openai = new OpenAI();             // reads OPENAI_API_KEY

const r = await openai.chat.completions.create({
  model: MODEL,
  messages: [
    { role: 'system', content: 'You answer concisely.' },
    { role: 'user', content: 'What is a token?' },
  ],
});
console.log(r.choices[0].message.content);
console.log(r.usage);    // { prompt_tokens, completion_tokens, total_tokens }
