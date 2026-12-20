// packages/core/src/rag/file-store.ts
import { readFile, writeFile } from 'node:fs/promises';
import { MemoryStore } from './memory-store.js';

export class FileStore extends MemoryStore {
  constructor(private path: string) { super(); }
  async load(): Promise<void> {
    try {
      const j = JSON.parse(await readFile(this.path, 'utf8'));
      this.docs = new Map(j.docs); this.chunks = j.chunks;
    } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e; }
  }
  async save(): Promise<void> {
    await writeFile(this.path, JSON.stringify({ docs: [...this.docs], chunks: this.chunks }));
  }
}
