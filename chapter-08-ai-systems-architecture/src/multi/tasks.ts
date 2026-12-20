// src/multi/tasks.ts
export type TaskStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
export interface Task { id: string; status: TaskStatus; createdAt: string; updatedAt: string; currentStep?: string; result?: unknown; error?: string; checkpoint?: Record<string, unknown> }

export class TaskRepository {
  private m = new Map<string, Task>();
  create(id: string, now: string): Task { const t: Task = { id, status: 'queued', createdAt: now, updatedAt: now }; this.m.set(id, t); return t; }
  get(id: string) { return this.m.get(id); }
  update(id: string, patch: Partial<Task>, now: string) { const t = this.m.get(id); if (!t) throw new Error('Nonexistent task'); Object.assign(t, patch, { updatedAt: now }); return t; }
}

/** Runs steps with a checkpoint: if it crashes midway, the resume skips the steps already completed. */
export async function runWithCheckpoint(repo: TaskRepository, id: string, steps: { name: string; f: (cp: Record<string, unknown>) => Promise<Record<string, unknown>> }[], now: () => string) {
  const t = repo.get(id)!; repo.update(id, { status: 'running' }, now()); const cp = { ...(t.checkpoint ?? {}) };
  try {
    for (const e of steps) {
      if (cp[`done:${e.name}`]) continue;                                           // already completed: skip (do not pay again)
      repo.update(id, { currentStep: e.name }, now());
      Object.assign(cp, await e.f(cp), { [`done:${e.name}`]: true });
      repo.update(id, { checkpoint: { ...cp } }, now());                        // persist after each step
    }
    return repo.update(id, { status: 'completed', result: cp, currentStep: undefined }, now());
  } catch (e) { return repo.update(id, { status: 'failed', error: (e as Error).message }, now()); }
}
