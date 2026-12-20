// src/integrations/jira.ts
import { request, type HttpOptions } from './http.js';
import type { Board, NewTask } from './contract.js';

const adf = (text: string) => ({ type: 'doc', version: 1, content: text.split(/\n{2,}/).map(p => ({ type: 'paragraph', content: [{ type: 'text', text: p }] })) });

export function jira(cfg: { base: string; email: string; token: string; project: string; type?: string }, http: HttpOptions = {}): Board {
  const auth = 'Basic ' + Buffer.from(`${cfg.email}:${cfg.token}`).toString('base64');
  const headers = { Authorization: auth, 'Content-Type': 'application/json', Accept: 'application/json' };
  return {
    name: 'jira',
    async createTask(t: NewTask) {
      const fields: Record<string, unknown> = { project: { key: cfg.project }, issuetype: { name: cfg.type ?? 'Task' }, summary: t.title.slice(0, 250), description: adf(t.description + (t.sourceUrl ? `\n\nSource: ${t.sourceUrl}` : '')), labels: [...(t.labels ?? []), 'idem-' + t.idempotencyKey.replace(/[^A-Za-z0-9_-]/g, '_')] };
      if (t.owner) fields.assignee = { accountId: t.owner };
      if (t.dueDate) fields.duedate = t.dueDate;
      const r = await request(`${cfg.base}/rest/api/3/issue`, { method: 'POST', headers, body: JSON.stringify({ fields }) }, http);
      const j = await r.json() as { key: string };
      return { id: j.key, url: `${cfg.base}/browse/${j.key}`, alreadyExisted: false };
    },
    async comment(id, text) { await request(`${cfg.base}/rest/api/3/issue/${id}/comment`, { method: 'POST', headers, body: JSON.stringify({ body: adf(text) }) }, http); },
    async changeStatus(id, status) {
      const r = await request(`${cfg.base}/rest/api/3/issue/${id}/transitions`, { headers }, http);
      const { transitions } = await r.json() as { transitions: { id: string; name: string; to: { name: string } }[] };
      const target = transitions.find(x => x.to.name.toLowerCase() === status.toLowerCase() || x.name.toLowerCase() === status.toLowerCase());
      if (!target) throw new Error(`Transition to "${status}" unavailable. Available: ${transitions.map(x => x.to.name).join(', ')}`);
      await request(`${cfg.base}/rest/api/3/issue/${id}/transitions`, { method: 'POST', headers, body: JSON.stringify({ transition: { id: target.id } }) }, http);
    }
  };
}
