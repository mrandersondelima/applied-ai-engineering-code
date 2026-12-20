// src/tuning/model-registry.ts
export type ModelState = 'candidate' | 'canary' | 'production' | 'retired';
export interface ModelRecord {
  id: string; provider: string; baseModel: string; tunedModel: string; dataVersion: string;
  hyperparameters: Record<string, unknown>; metrics?: Record<string, number>;
  state: ModelState; createdAt: string; replaces?: string;
}

export class ModelRegistry {
  private items = new Map<string, ModelRecord>();
  constructor(private now: () => string = () => new Date().toISOString()) {}

  register(r: Omit<ModelRecord, 'state' | 'createdAt'>): ModelRecord {
    if (this.items.has(r.id)) throw new Error(`A model with id ${r.id} already exists`);
    const created: ModelRecord = { ...r, state: 'candidate', createdAt: this.now() };
    this.items.set(r.id, created); return created;
  }
  get(id: string): ModelRecord { const m = this.items.get(id); if (!m) throw new Error(`Nonexistent model: ${id}`); return m; }
  inProduction(): ModelRecord | undefined { return [...this.items.values()].find(m => m.state === 'production'); }

  updateMetrics(id: string, metrics: Record<string, number>) { this.get(id).metrics = { ...this.get(id).metrics, ...metrics }; }
  startCanary(id: string) { const m = this.get(id); if (m.state !== 'candidate') throw new Error('Only candidates enter canary'); m.state = 'canary'; }

  /** Promotes to the production state if it passes the gate (which receives the metrics). The current one goes to 'retired' and is kept as 'replaces'. */
  promote(id: string, gate: (metrics: Record<string, number>) => boolean) {
    const m = this.get(id);
    if (!m.metrics) throw new Error('No evaluation metrics: it cannot be promoted');
    if (!gate(m.metrics)) throw new Error('The metrics do not pass the promotion gate');
    const current = this.inProduction();
    if (current && current.id !== id) { current.state = 'retired'; m.replaces = current.id; }
    m.state = 'production';
  }

  /** Rolls back: the current model becomes 'retired' and the one it replaced returns to 'production'. */
  rollback(): ModelRecord {
    const current = this.inProduction();
    if (!current?.replaces) throw new Error('There is no previous version to go back to');
    const previous = this.get(current.replaces);
    current.state = 'retired'; previous.state = 'production';
    return previous;
  }
  list(): ModelRecord[] { return [...this.items.values()]; }
}
