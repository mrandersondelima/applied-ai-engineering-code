// packages/core/src/rag/chunking.ts
export interface ChunkOptions { size: number; overlap: number }

/** A character sliding window. E.g.: a text of 1000, size 400, overlap 100 => [0,400) [300,700) [600,1000). */
export function splitByWindow(text: string, { size, overlap }: ChunkOptions): string[] {
  if (size <= 0) throw new Error('size must be positive');
  if (overlap < 0 || overlap >= size) throw new Error('overlap must be in [0, size)');
  const t = text.trim();
  if (t.length === 0) return [];
  const output: string[] = [];
  let start = 0;
  while (true) {
    const end = Math.min(start + size, t.length);
    output.push(t.slice(start, end));
    if (end >= t.length) break;
    start = end - overlap;
  }
  return output;
}

/** Groups paragraphs up to `size`; paragraphs longer than that fall back to the sliding window. */
export function splitByParagraphs(text: string, op: ChunkOptions): string[] {
  const paragraphs = text.split(/\n\s*\n/).map(p => p.trim()).filter(p => p.length > 0);
  const output: string[] = [];
  let current = '';
  const close = () => { if (current) { output.push(current); current = ''; } };
  for (const p of paragraphs) {
    if (p.length > op.size) {
      close();
      output.push(...splitByWindow(p, op));
    } else if (current && current.length + 2 + p.length > op.size) {
      close();
      current = p;
    } else {
      current = current ? `${current}\n\n${p}` : p;
    }
  }
  close();
  return output;
}

/** Prefixes the title to give the chunk context (improves retrieval). */
export const withContext = (title: string, chunk: string) => `[${title}]\n${chunk}`;
