import { GoogleGenAI } from '@google/genai';

const MODEL = 'gemini-3.5-flash';            // check the current name
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const r = await ai.models.generateContent({
  model: MODEL,
  contents: 'What is a token? Answer concisely.',
  config: { systemInstruction: 'You are a clear teacher.', temperature: 0.3 },
});
console.log(r.text);
console.log(r.usageMetadata);
