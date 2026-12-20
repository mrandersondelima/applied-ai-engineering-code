// bot.mjs — channel-independent core
import OpenAI from 'openai';
import fs from 'node:fs';

const openai = new OpenAI();
const histories = new Map();   // per conversation; in production: Redis/database, with a limit and summarization (section 2.4.5)

async function normalize(msg) {
  // msg: { type: 'text'|'audio'|'image'|'video'|'pdf', text?, path?, caption? }
  switch (msg.type) {
    case 'text':
      return [{ type: 'text', text: msg.text }];
    case 'audio': {
      const t = await openai.audio.transcriptions.create({
        file: fs.createReadStream(msg.path), model: 'gpt-transcribe', language: 'en' });
      return [{ type: 'text', text: `(transcribed audio) ${t.text}` }];
    }
    case 'image': {
      const b64 = fs.readFileSync(msg.path).toString('base64');
      return [
        ...(msg.caption ? [{ type: 'text', text: msg.caption }] : []),
        { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b64}`, detail: 'auto' } },
      ];
    }
    case 'video': {
      const summary = await analyzeVideo(msg.path);          // 2.10.2
      return [{ type: 'text', text: `(analyzed video)\n${summary}\n${msg.caption ?? ''}` }];
    }
    default:
      throw new Error(`unsupported type: ${msg.type}`);
  }
}

export async function respond(conversationId, msg) {
  const parts = await normalize(msg);
  const history = histories.get(conversationId) ?? [{ role: 'system', content:
    'You are the assistant of store X. Answer in at most 4 sentences. ' +
    'If you receive a photo of a defective product, describe the problem and ask for the order number.' }];
  history.push({ role: 'user', content: parts });

  const r = await openai.chat.completions.create({ model: 'gpt-6-luna', messages: history, max_tokens: 400 });
  const answer = r.choices[0].message.content;
  history.push({ role: 'assistant', content: answer });
  histories.set(conversationId, history.slice(-12));            // history window

  return answer;
}

// Audio reply (optional): when the user sent audio, return audio.
export async function speak(text) {
  const a = await openai.audio.speech.create({ model: 'gpt-4o-mini-tts', voice: 'alloy', input: text });
  return Buffer.from(await a.arrayBuffer());
}
