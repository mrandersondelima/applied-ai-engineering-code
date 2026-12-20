import { createUserContent, createPartFromUri } from '@google/genai';

let file = await ai.files.upload({ file: 'lecture.mp4', config: { mimeType: 'video/mp4' } });
while (file.state === 'PROCESSING') {          // videos must finish processing
  await new Promise(r => setTimeout(r, 3000));
  file = await ai.files.get({ name: file.name });
}
if (file.state === 'FAILED') throw new Error('failed to process the video');

const r = await ai.models.generateContent({
  model: MODEL_GEMINI,
  contents: createUserContent([
    createPartFromUri(file.uri, file.mimeType),
    'Summarize the lecture in topics and give the minute at which each topic starts (mm:ss).',
  ]),
});
console.log(r.text);
