import { InferenceClient } from '@huggingface/inference';

const hf = new InferenceClient(process.env.HF_TOKEN);
const r = await hf.chatCompletion({
  model: 'meta-llama/Llama-3.1-8B-Instruct',   // any hosted chat model
  messages: [{ role: 'user', content: 'What is a token?' }],
  max_tokens: 300,
});
console.log(r.choices[0].message.content);
