Stage 1: extract    -> from the list of comments, extract topics and citations (JSON)
Stage 2: classify   -> sentiment and urgency per topic (JSON)
Stage 3: prioritize -> sort topics by impact (rules in code!)
Stage 4: write     -> write the executive summary
import { generate } from './llm.mjs';           // layer from section 2.3
const M = 'gpt-6-luna';

async function json(system, prompt) {
  const { text } = await generate('openai', { model: M, system, prompt, temperature: 0 });
  return JSON.parse(text.replace(/^```json\s*|```$/g, '').trim());
}

async function report(comments) {
  // 1. extract
  const topics = await json(
    'You extract topics. Answer only with JSON: [{"topic": string, "citations": string[]}]',
    comments.join('\n'));

  // 2. classify (one call per topic, in parallel)
  const classified = await Promise.all(topics.map(async t => ({
    ...t,
    ...(await json(
      'Classify the topic. Answer only with JSON: {"sentiment": "positive"|"neutral"|"negative", "urgency": 1-5}',
      JSON.stringify(t))),
  })));

  // 3. prioritize: deterministic logic in code, not in the LLM
  classified.sort((a, b) => b.urgency * b.citations.length - a.urgency * a.citations.length);

  // 4. write
  const { text } = await generate('openai', {
    model: M, temperature: 0.4,
    system: 'You write clear executive summaries, in up to 150 words.',
    prompt: `Prioritized topics:\n${JSON.stringify(classified, null, 2)}`,
  });
  return text;
}
