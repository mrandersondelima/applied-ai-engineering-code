// src/rag-docs.ts
export interface Chunk { id: string; path: string; text: string; source: string; updatedAt: string }

/** Splits Markdown by headings (#, ##, ###), without cutting code blocks. */
export function splitMarkdown(md: string, source: string, updatedAt: string, maxChars = 1500): Chunk[] {
  const lines = md.split('\n'); const chunks: Chunk[] = [];
  const stack: string[] = []; let buf: string[] = []; let insideCode = false;
  const flush = () => {
    const text = buf.join('\n').trim(); buf = [];
    if (!text) return;
    for (let i = 0; i < text.length; i += maxChars)
      chunks.push({ id: `${source}#${chunks.length}`, path: stack.join(' > '), text: text.slice(i, i + maxChars), source, updatedAt });
  };
  for (const l of lines) {
    if (l.startsWith('```')) insideCode = !insideCode;
    const t = !insideCode && /^(#{1,3})\s+(.*)/.exec(l);
    if (t) { flush(); stack.length = t[1].length - 1; stack[t[1].length - 1] = t[2].trim(); }
    else buf.push(l);
  }
  flush(); return chunks;
}

/** Simple hybrid score: cosine + a bonus for exact query terms. */
export function score(query: string, qVec: number[], t: Chunk, tVec: number[]) {
  const cos = (a: number[], b: number[]) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] ** 2; y += b[i] ** 2; } return d / (Math.sqrt(x * y) || 1); };
  const terms = query.toLowerCase().split(/\W+/).filter(w => w.length > 3);
  const target = (t.path + ' ' + t.text).toLowerCase();
  const exact = terms.length ? terms.filter(w => target.includes(w)).length / terms.length : 0;
  return 0.7 * cos(qVec, tVec) + 0.3 * exact;
}
