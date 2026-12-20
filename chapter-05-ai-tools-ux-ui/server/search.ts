// server/search.ts
export interface Embedder { embed(texts: string[]): Promise<number[][]> }
const cos = (a: number[], b: number[]) => { let d = 0, na = 0, nb = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] ** 2; nb += b[i] ** 2; } return d / (Math.sqrt(na) * Math.sqrt(nb) || 1); };

export class SemanticIndex<T extends { id: string; text: string }> {
  private vectors = new Map<string, number[]>();
  constructor(private items: T[], private emb: Embedder) {}
  async build() { const v = await this.emb.embed(this.items.map(i => i.text)); this.items.forEach((it, k) => this.vectors.set(it.id, v[k])); }
  async search(query: string, k = 5, minimum = 0.3, filter: (i: T) => boolean = () => true) {
    const [q] = await this.emb.embed([query]);
    return this.items.filter(filter)
      .map(i => ({ item: i, score: cos(q, this.vectors.get(i.id)!) }))
      .filter(r => r.score >= minimum).sort((a, b) => b.score - a.score).slice(0, k);
  }
}
