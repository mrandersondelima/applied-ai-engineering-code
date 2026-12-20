// src/tools/tasks.ts
import * as z from 'zod/v4';
import type { Tool } from '../tools.js';

export interface Task { id: number; title: string; status: 'pending' | 'done' | 'cancelled'; }
export class TaskList {
  items: Task[] = []; private next = 1;
  summary() { return this.items.map(t => `${t.id}. [${t.status}] ${t.title}`).join('\n') || '(empty)'; }

  tools(): Tool<any>[] {
    const list = this;
    return [
      { name: 'create-task', description: 'Adds a task to the work list.', args: z.object({ title: z.string().min(3) }),
        run: async ({ title }: any) => { list.items.push({ id: list.next++, title, status: 'pending' }); return list.summary(); } },
      { name: 'complete-task', description: 'Marks a task as done, by id.', args: z.object({ id: z.number().int() }),
        run: async ({ id }: any) => { const t = list.items.find(x => x.id === id); if (!t) throw new Error(`Task ${id} does not exist`); t.status = 'done'; return list.summary(); } },
      { name: 'cancel-task', description: 'Cancels a task that no longer makes sense, by id.', args: z.object({ id: z.number().int() }),
        run: async ({ id }: any) => { const t = list.items.find(x => x.id === id); if (!t) throw new Error(`Task ${id} does not exist`); t.status = 'cancelled'; return list.summary(); } }
    ];
  }
}
