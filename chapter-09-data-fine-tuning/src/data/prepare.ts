// src/data/prepare.ts
import { readJSONL, writeJSONL } from './jsonl.js';
import { normalizeText, removeQuoteAndSignature, withinSize } from './cleaning.js';
import { maskPII } from './pii.js';
import { deduplicate } from './dedup.js';
import { distribution, capPerClass } from './balancing.js';
import { split } from './split.js';
import { audit, leakage } from './audit.js';
import { writeManifest } from './manifest.js';
import { ChatExample } from './schema.js';

interface Raw { id: string; customerId: string; text: string; type: string; order: string | null; urgency: 'low' | 'medium' | 'high' }
export const SYSTEM = 'Extract the fields from the customer\'s message and answer only with JSON: {"type","order","urgency"}.';

export const toExample = (m: Raw & { text: string }): ChatExample => ({
  messages: [
    { role: 'system', content: SYSTEM }, { role: 'user', content: m.text },
    { role: 'assistant', content: JSON.stringify({ type: m.type, order: m.order, urgency: m.urgency }) }   // fixed field order
  ]
});

export async function prepare(input: string, outDir: string, perClassCap = 200) {
  const read: Raw[] = [];
  for await (const l of readJSONL<Raw>(input)) if ('value' in l) read.push(l.value);

  const clean = read
    .map(m => ({ ...m, text: maskPII(removeQuoteAndSignature(normalizeText(m.text))).text }))   // PII first in the data that moves on
    .filter(m => withinSize(m.text, 3, 600));
  const { kept } = deduplicate(clean, m => m.text, 0.85);

  const parts = split(kept, m => m.customerId);                       // splits BEFORE balancing: the test set keeps the real distribution
  const train = capPerClass(parts.train, m => m.type, perClassCap);   // balances only the training set

  const sets = { train: train.map(toExample), validation: parts.validation.map(toExample), test: parts.test.map(toExample) };
  const leaked = leakage(sets.train, sets.test);
  if (leaked.length) throw new Error(`Leakage between train and test: ${leaked.length} examples`);

  const files = [];
  for (const [name, ex] of Object.entries(sets)) {
    const path = `${outDir}/${name}.jsonl`;
    const rep = audit(ex, 4000); if (rep.invalid.length) throw new Error(`Invalid examples in ${name}`);
    files.push({ name: `${name}.jsonl`, path, lines: await writeJSONL(path, ex) });
  }
  await writeManifest(`${outDir}/manifest.json`, files, { version: 'v1', perClassCap, dedupThreshold: 0.85, trainDist: distribution(train, m => m.type) });
  return files;
}
