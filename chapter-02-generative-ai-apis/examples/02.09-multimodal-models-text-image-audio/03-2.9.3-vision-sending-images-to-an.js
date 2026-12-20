const r = await ai.models.generateContent({
  model: MODEL_GEMINI,
  contents: [
    { inlineData: { mimeType: 'image/jpeg', data: bytes.toString('base64') } },
    { text: 'Describe the image and list the visible objects.' },
  ],
});
console.log(r.text);
