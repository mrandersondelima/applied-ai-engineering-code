// src/rag/multi-index.ts
import * as z from 'zod/v4';
import type { LLM } from '../kit/llm.js';
import type { Filter, Result } from './basic.js';
import { rrf } from './hybrid.js';

export interface Source { name: string; description: string; search(query: string, k: number, filter?: Filter): Promise<Result[]> }

/** Router: the model chooses 1 to 3 sources; invented names are discarded; on failure, it searches all of them. */
export async function chooseSources(llm: LLM, sources: Source[], question: string): Promise<string[]> {
  const names = sources.map(f => f.name);
  try {
    const r = await llm.chat([
      { role: 'system', content: `Choose 1 to 3 sources to answer the question.\nSources:\n${sources.map(f => `- ${f.name}: ${f.description}`).join('\n')}\nAnswer JSON only: {"sources":["name"]}` },
      { role: 'user', content: question }
    ], { temperature: 0 });
    const p = z.object({ sources: z.array(z.string()).min(1).max(3) }).parse(JSON.parse(r.content));
    const valid = p.sources.filter(n => names.includes(n));
    return valid.length ? valid : names;
  } catch { return names; }
}

/** Searches the chosen sources, marks the origin on each chunk, and fuses by position. */
export async function multiIndexSearch(sources: Source[], chosen: string[], query: string, k = 4, filter?: Filter): Promise<Result[]> {
  const targets = sources.filter(f => chosen.includes(f.name));
  const lists = await Promise.all(targets.map(async f =>
    (await f.search(query, k * 2, filter)).map(r => ({ ...r, chunk: { ...r.chunk, id: `${f.name}:${r.chunk.id}`, meta: { ...r.chunk.meta, source: f.name } } }))));
  return rrf(lists, k);
}
