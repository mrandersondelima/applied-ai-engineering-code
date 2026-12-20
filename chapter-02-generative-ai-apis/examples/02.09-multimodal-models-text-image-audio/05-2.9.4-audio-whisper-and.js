import fs from 'node:fs';

const t = await openai.audio.transcriptions.create({
  file: fs.createReadStream('meeting.mp3'),
  model: 'gpt-transcribe',
  language: 'en',                       // helps accuracy and speed
  response_format: 'verbose_json',      // includes time-stamped segments
  timestamp_granularities: ['segment'],
});
console.log(t.text);
for (const s of t.segments) console.log(`[${s.start.toFixed(1)}s] ${s.text}`);
