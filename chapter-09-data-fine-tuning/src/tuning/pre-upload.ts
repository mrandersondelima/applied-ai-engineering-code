// src/tuning/pre-upload.ts
import { readJSONL } from '../data/jsonl.js';
import { audit } from '../data/audit.js';
import { trainingCostUSD } from '../fundamentals/training-cost.js';

export async function validateBeforeUpload(path: string, o: { minExamples: number; tokenLimit: number; epochs: number; usdPerMillion: number }) {
  const raw: unknown[] = [];
  for await (const l of readJSONL(path)) { if ('error' in l) throw new Error(`Line ${l.line} is invalid: ${l.error}`); raw.push(l.value); }
  const rep = audit(raw, o.tokenLimit);
  const problems: string[] = [];
  if (rep.total < o.minExamples) problems.push(`Too few examples (${rep.total} < ${o.minExamples})`);
  if (rep.invalid.length) problems.push(`${rep.invalid.length} invalid examples (first: line ${rep.invalid[0].index + 1}: ${rep.invalid[0].reason})`);
  if (rep.aboveLimit.length) problems.push(`${rep.aboveLimit.length} examples above ${o.tokenLimit} tokens`);
  const estimatedCostUSD = trainingCostUSD(rep.tokens.total * o.epochs, o.usdPerMillion);
  if (problems.length) throw new Error(problems.join('\n'));
  return { ...rep, estimatedCostUSD };
}
