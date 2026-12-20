// usage
import { summarize } from './prompts/summarize.v2.mjs';
const r = await generate('openai', {
  model: M, system: summarize.system,
  prompt: summarize.user({ audience: 'executive board', maxWords: 80, text }),
});
