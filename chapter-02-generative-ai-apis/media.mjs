// media.mjs — pipeline: video -> audio -> transcription + frames -> description -> summary
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import OpenAI from 'openai';

const sh = promisify(execFile);
const openai = new OpenAI();

export async function analyzeVideo(video, { everySeconds = 10, maxFrames = 12 } = {}) {
  const dir = await fs.mkdtemp('/tmp/video-');

  // 1. audio and frames with ffmpeg
  await sh('ffmpeg', ['-y', '-i', video, '-vn', '-ac', '1', '-ar', '16000', '-b:a', '48k', `${dir}/audio.mp3`]);
  await sh('ffmpeg', ['-y', '-i', video, '-vf', `fps=1/${everySeconds},scale=768:-1`, '-frames:v', String(maxFrames), `${dir}/f_%03d.jpg`]);

  // 2. transcription with timestamps
  const t = await openai.audio.transcriptions.create({
    file: (await import('node:fs')).createReadStream(`${dir}/audio.mp3`),
    model: 'gpt-transcribe', /* check in the current model whether verbose_json and timestamps are supported */ response_format: 'verbose_json', timestamp_granularities: ['segment'], language: 'en',
  });
  const speech = t.segments.map(s => `[${Math.floor(s.start)}s] ${s.text.trim()}`).join('\n');

  // 3. frames in order, with their timestamp
  const files = (await fs.readdir(dir)).filter(f => f.startsWith('f_')).sort();
  const imageParts = [];
  for (const [i, name] of files.entries()) {
    const b64 = (await fs.readFile(`${dir}/${name}`)).toString('base64');
    imageParts.push({ type: 'text', text: `Frame at ${i * everySeconds}s:` });
    imageParts.push({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b64}`, detail: 'low' } });
  }

  // 4. synthesis
  const r = await openai.chat.completions.create({
    model: 'gpt-6-luna', temperature: 0.2,
    messages: [
      { role: 'system', content: 'You summarize videos by combining what is said and what is shown. Do not invent what does not appear.' },
      { role: 'user', content: [
        { type: 'text', text: `Transcript with timestamps:\n${speech}\n\nNow the frames:` },
        ...imageParts,
        { type: 'text', text: 'Deliver: (1) a 3-sentence summary; (2) a timeline with mm:ss and topic; (3) action items mentioned.' },
      ] },
    ],
  });
  await fs.rm(dir, { recursive: true, force: true });
  return r.choices[0].message.content;
}
