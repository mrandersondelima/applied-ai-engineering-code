// src/ai.ts
import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';

const app = initializeApp({ /* firebaseConfig for your project */ });

// Local development: enable the debug token BEFORE initializeAppCheck
// (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = true;   // copy the token from the browser console and register it in Firebase
initializeAppCheck(app, {
  provider: new ReCaptchaEnterpriseProvider('YOUR_SITE_KEY'),   // production provider: check the options in the documentation
  isTokenAutoRefreshEnabled: true
});

const ai = getAI(app, { backend: new GoogleAIBackend() });
export const model = getGenerativeModel(ai, {
  model: 'gemini-3.5-flash',                       // confirm the available model in the documentation
  systemInstruction: 'You are the Coffee Shop assistant. Answer in English and in up to 5 sentences.',
  generationConfig: { maxOutputTokens: 400, temperature: 0.4 }
});
