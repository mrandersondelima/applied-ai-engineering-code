// src/json.ts
export function extractJson(text: string): unknown {
  const start = text.search(/[\[{]/);
  if (start < 0) throw new Error('no JSON');
  const close = text[start] === '{' ? '}' : ']';
  const end = text.lastIndexOf(close);
  if (end < start) throw new Error('incomplete JSON');
  return JSON.parse(text.slice(start, end + 1)); // throws SyntaxError if invalid
}
