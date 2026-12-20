const img = await openai.images.generate({
  model: 'gpt-image-1', prompt: 'Minimalist logo of a coffee shop called Aroma, shades of brown, white background',
  size: '1024x1024',
});
await fs.promises.writeFile('logo.png', Buffer.from(img.data[0].b64_json, 'base64'));
