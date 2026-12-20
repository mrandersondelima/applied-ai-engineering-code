// src/rag-runbooks.ts
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

export interface Chunk { id: string; text: string; path: string; headings: string[]; meta: { service: string; type: 'runbook' | 'postmortem'; review?: string; file: string } }

/** Reads Markdown with simple front matter (--- key: value ---) and splits it by headings, preserving the path. */
export function splitDocument(md: string, file: string): Chunk[] {
  let body = md; const meta: Record<string, string> = {};
  const fm = md.match(/^---\n([\s\S]*?)\n---\n/);
  if (fm) { for (const l of fm[1].split('\n')) { const [k, ...v] = l.split(':'); if (k) meta[k.trim()] = v.join(':').trim(); } body = md.slice(fm[0].length); }

  const chunks: Chunk[] = []; const stack: string[] = []; let buffer: string[] = [];
  const close = () => {
    const text = buffer.join('\n').trim();
    if (text.length > 40) chunks.push({
      id: `${file}#${chunks.length}`, text: `${stack.join(' > ')}\n\n${text}`, path: stack.join(' > '), headings: [...stack],
      meta: { service: meta.service ?? 'general', type: (meta.type as any) ?? 'runbook', review: meta.review, file }
    });
    buffer = [];
  };
  for (const line of body.split('\n')) {
    const h = line.match(/^(#{1,4})\s+(.*)/);
    if (h) { close(); const level = h[1].length; stack.length = level - 1; stack[level - 1] = h[2].trim(); }
    else buffer.push(line);
  }
  close();
  return chunks;                                           // if a section exceeds the limit, subdivide by paragraphs without breaking numbered lists
}

export async function loadFolder(dir: string): Promise<Chunk[]> {
  const out: Chunk[] = [];
  for (const name of await readdir(dir)) {
    const p = join(dir, name); const s = await stat(p);
    if (s.isDirectory()) out.push(...await loadFolder(p));
    else if (name.endsWith('.md')) out.push(...splitDocument(await readFile(p, 'utf8'), p));
  }
  return out;
}
