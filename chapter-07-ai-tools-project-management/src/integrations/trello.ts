// src/integrations/trello.ts
import { request, type HttpOptions } from './http.js';
import type { Board, NewTask } from './contract.js';

export function trello(cfg: { key: string; token: string; initialList: string; listsByStatus: Record<string, string> }, http: HttpOptions = {}): Board {
  const q = (extra: Record<string, string>) => new URLSearchParams({ key: cfg.key, token: cfg.token, ...extra }).toString();
  return {
    name: 'trello',
    async createTask(t: NewTask) {
      const desc = `${t.description}${t.sourceUrl ? `\n\nSource: ${t.sourceUrl}` : ''}\n\n[key: ${t.idempotencyKey}]`;
      const params: Record<string, string> = { idList: cfg.initialList, name: t.title, desc };
      if (t.dueDate) params.due = new Date(t.dueDate + 'T12:00:00Z').toISOString();
      if (t.owner) params.idMembers = t.owner;
      const r = await request(`https://api.trello.com/1/cards?${q(params)}`, { method: 'POST' }, http);
      const j = await r.json() as { id: string; shortUrl: string };
      return { id: j.id, url: j.shortUrl, alreadyExisted: false };
    },
    async comment(id, text) { await request(`https://api.trello.com/1/cards/${id}/actions/comments?${q({ text })}`, { method: 'POST' }, http); },
    async changeStatus(id, status) {
      const list = cfg.listsByStatus[status]; if (!list) throw new Error(`Unknown status: ${status}`);
      await request(`https://api.trello.com/1/cards/${id}?${q({ idList: list })}`, { method: 'PUT' }, http);
    }
  };
}
