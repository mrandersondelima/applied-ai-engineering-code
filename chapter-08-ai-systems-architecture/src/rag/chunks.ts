// src/rag/chunks.ts
export interface Chunk { id: string; docId: string; text: string; meta: Record<string, string> }

export function split(docId: string, text: string, o: { size?: number; overlap?: number; meta?: Record<string, string> } = {}): Chunk[] {
  const size = o.size ?? 800, overlap = o.overlap ?? 100;
  if (overlap >= size) throw new Error('The overlap must be smaller than the size');
  const paragraphs = text.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
  const parts: string[] = []; let current = '';
  for (const p of paragraphs) {
    if (p.length > size) {                                          // giant paragraph: slice by window
      if (current) { parts.push(current); current = ''; }
      for (let i = 0; i < p.length; i += size - overlap) { parts.push(p.slice(i, i + size)); if (i + size >= p.length) break; }
      continue;
    }
    if (current && (current + '\n\n' + p).length > size) { parts.push(current); current = current.slice(-overlap) + '\n\n' + p; }   // overlap: tail of the previous chunk
    else current = current ? current + '\n\n' + p : p;
  }
  if (current) parts.push(current);
  return parts.map((t, i) => ({ id: `${docId}#${i}`, docId, text: t, meta: o.meta ?? {} }));
}
