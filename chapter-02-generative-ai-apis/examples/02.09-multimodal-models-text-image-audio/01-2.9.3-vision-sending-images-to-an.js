import fs from 'node:fs/promises';

const bytes = await fs.readFile('photo.jpg');
const dataUrl = `data:image/jpeg;base64,${bytes.toString('base64')}`;

const r = await openai.chat.completions.create({
  model: 'gpt-6-luna',                       // model with image support
  messages: [{
    role: 'user',
    content: [
      { type: 'text', text: 'Describe the image and list the visible objects.' },
      { type: 'image_url', image_url: { url: dataUrl, detail: 'auto' } },   // 'low' saves tokens
    ],
  }],
});
console.log(r.choices[0].message.content);
