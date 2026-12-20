// src/memory.ts
import { writeFile, readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { Embedder, cosine } from './embeddings.js';

export interface Fact { id: string; text: string; user: string; createdAt: string; vector: number[]; }

export class LongMemory {
  private facts: Fact[] = [];
  constructor(private emb: Embedder, private file?: string) {}

  async load() {
    if (!this.file) return;
    try { this.facts = JSON.parse(await readFile(this.file, 'utf8')); } catch { /* file does not exist yet */ }
  }
  private async save() { if (this.file) await writeFile(this.file, JSON.stringify(this.facts)); }

  async remember(user: string, text: string): Promise<Fact> {
    const [vector] = await this.emb.embed([text]);
    const f: Fact = { id: randomUUID(), text, user, createdAt: new Date().toISOString(), vector };
    this.facts.push(f); await this.save();
    return f;
  }

  async search(user: string, query: string, k = 3, minimum = 0.2): Promise<Fact[]> {
    const [q] = await this.emb.embed([query]);
    return this.facts
      .filter(f => f.user === user)                       // isolation per user
      .map(f => ({ f, s: cosine(q, f.vector) }))
      .filter(x => x.s >= minimum)
      .sort((a, b) => b.s - a.s).slice(0, k).map(x => x.f);
  }

  async forget(user: string, id: string) {                  // right to erasure (GDPR)
    this.facts = this.facts.filter(f => !(f.id === id && f.user === user)); await this.save();
  }
}
