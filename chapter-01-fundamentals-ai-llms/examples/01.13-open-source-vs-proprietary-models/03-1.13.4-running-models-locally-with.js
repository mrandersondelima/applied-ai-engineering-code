// The native API
const r = await fetch('http://localhost:11434/api/chat', {
  method: 'POST',
  body: JSON.stringify({
    model: 'llama3.2',
    stream: false,
    messages: [{ role: 'user', content: 'Who invented the Turing Test?' }],
  }),
});
console.log((await r.json()).message.content);

// Or the OpenAI-compatible API: just change the baseURL
import OpenAI from 'openai';
const local = new OpenAI({ baseURL: 'http://localhost:11434/v1', apiKey: 'ollama' });
const r2 = await local.chat.completions.create({
  model: 'llama3.2',
  messages: [{ role: 'user', content: 'Hello!' }],
});
