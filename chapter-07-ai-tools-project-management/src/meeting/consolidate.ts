// src/meeting/consolidate.ts
import { extractFromBlock, type ExtractionT } from './extraction.js';
import { verifyExtraction, dedupe, resolveDeadline, type Problem } from './verify.js';
import { blocks, mergeConsecutive, type Meeting } from './types.js';
import type { LLM } from '../llm.js';

export async function processMeeting(llm: LLM, original: Meeting, blockSize = 60) {
  const m: Meeting = { ...original, utterances: mergeConsecutive(original.utterances) };
  const bs = blocks(m.utterances, blockSize);
  const all: ExtractionT = { decisions: [], actions: [], risks: [], questions: [] }; const problems: Problem[] = [];
  for (const b of bs) {
    const e = await extractFromBlock(llm, m, b.from, b.to);
    problems.push(...verifyExtraction(e, m, b.from, b.to));
    all.decisions.push(...e.decisions); all.actions.push(...e.actions); all.risks.push(...e.risks); all.questions.push(...e.questions);
  }
  const actions = dedupe(all.actions, a => a.description).map(a => ({ ...a, deadline: resolveDeadline(a.deadlineText, m.date), needsReview: !a.owner || !resolveDeadline(a.deadlineText, m.date) }));
  return {
    meeting: m.id, blocks: bs.length,
    decisions: dedupe(all.decisions, d => d.text), actions,
    risks: dedupe(all.risks, x => x.text), questions: dedupe(all.questions, x => x.text),
    problems, status: 'draft' as const                     // only becomes minutes after human confirmation
  };
}
