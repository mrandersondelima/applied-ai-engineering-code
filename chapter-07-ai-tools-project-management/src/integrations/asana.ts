// src/integrations/asana.ts
import { request, type HttpOptions } from './http.js';
import type { Board, NewTask } from './contract.js';

export function asana(cfg: { token: string; projectGid: string }, http: HttpOptions = {}): Board {
  const headers = { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json', Accept: 'application/json' };
  const base = 'https://app.asana.com/api/1.0';
  return {
    name: 'asana',
    async createTask(t: NewTask) {
      const data: Record<string, unknown> = { name: t.title, notes: `${t.description}${t.sourceUrl ? `\n\nSource: ${t.sourceUrl}` : ''}\n\n[key: ${t.idempotencyKey}]`, projects: [cfg.projectGid] };
      if (t.owner) data.assignee = t.owner;
      if (t.dueDate) data.due_on = t.dueDate;
      const r = await request(`${base}/tasks`, { method: 'POST', headers, body: JSON.stringify({ data }) }, http);
      const j = await r.json() as { data: { gid: string; permalink_url: string } };
      return { id: j.data.gid, url: j.data.permalink_url, alreadyExisted: false };
    },
    async comment(id, text) { await request(`${base}/tasks/${id}/stories`, { method: 'POST', headers, body: JSON.stringify({ data: { text } }) }, http); },
    async changeStatus(id, status) {
      if (status.toLowerCase() === 'done') await request(`${base}/tasks/${id}`, { method: 'PUT', headers, body: JSON.stringify({ data: { completed: true } }) }, http);
      else throw new Error('Asana: use sections/custom fields for other statuses (not implemented in this example)');
    }
  };
}
