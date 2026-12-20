import { model } from './ai';

export async function ask(text: string, onReceive: (partial: string) => void) {
  const result = await model.generateContentStream(text);
  let accumulated = '';
  for await (const part of result.stream) {
    accumulated += part.text();
    onReceive(accumulated);                       // updates the screen with each chunk
  }
  return accumulated;
}

// conversation with short-term memory
const chat = model.startChat({ history: [] });
const r = await chat.sendMessage('Which coffee do you recommend for filter brewing?');
console.log(r.response.text());
