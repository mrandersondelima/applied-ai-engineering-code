import { readFile } from 'node:fs/promises';

const cases = JSON.parse(await readFile('cases.json', 'utf8'));
// [{ "input": "...", "expected": "urgent" }, ...]

let hits = 0; const errors = [];
for (const c of cases) {
  const { text } = await generate('openai', { model: M, temperature: 0,
    system: 'Classify as: urgent, normal, low. Answer only with the word.', prompt: c.input });
  const ok = text.trim().toLowerCase() === c.expected;
  if (ok) hits++; else errors.push({ ...c, obtained: text });
}
console.log(`Accuracy: ${(100 * hits / cases.length).toFixed(1)}%`);
console.table(errors);
