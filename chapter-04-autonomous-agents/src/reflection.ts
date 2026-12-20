// src/reflection.ts
import type { LLM } from './llm.js';

export async function writeWithReflection(llm: LLM, task: string, criteria: string[], maxRounds = 2) {
  let draft = (await llm.chat([{ role: 'user', content: task }])).content;

  for (let round = 1; round <= maxRounds; round++) {
    const critique = (await llm.chat([
      { role: 'system', content: 'You are a rigorous reviewer. Check the text against each criterion. Answer "APPROVED" if all are met; otherwise list concrete problems, one per line.' },
      { role: 'user', content: `Criteria:\n- ${criteria.join('\n- ')}\n\nText:\n${draft}` }
    ])).content.trim();
    if (critique.startsWith('APPROVED')) return { text: draft, rounds: round - 1 };

    draft = (await llm.chat([
      { role: 'user', content: `${task}\n\nCurrent draft:\n${draft}\n\nProblems pointed out:\n${critique}\n\nRewrite, fixing the problems.` }
    ])).content;
  }
  return { text: draft, rounds: maxRounds };
}
