// src/integrations/notion.ts
import { request, type HttpOptions } from './http.js';
import type { Board, NewTask } from './contract.js';

export function notion(cfg: { token: string; databaseId: string; version?: string; props?: { title: string; status: string; deadline: string; key: string } }, http: HttpOptions = {}): Board {
  const p = cfg.props ?? { title: 'Name', status: 'Status', deadline: 'Deadline', key: 'Key' };       // column names of YOUR database
  const headers = { Authorization: `Bearer ${cfg.token}`, 'Notion-Version': cfg.version ?? '2022-06-28', 'Content-Type': 'application/json' };
  return {
    name: 'notion',
    async createTask(t: NewTask) {
      const properties: Record<string, unknown> = { [p.title]: { title: [{ text: { content: t.title } }] }, [p.key]: { rich_text: [{ text: { content: t.idempotencyKey } }] } };
      if (t.dueDate) properties[p.deadline] = { date: { start: t.dueDate } };
      const children = [{ object: 'block', type: 'paragraph', paragraph: { rich_text: [{ type: 'text', text: { content: (t.description + (t.sourceUrl ? `\n\nSource: ${t.sourceUrl}` : '')).slice(0, 1900) } }] } }];   // size limit per block
      const r = await request('https://api.notion.com/v1/pages', { method: 'POST', headers, body: JSON.stringify({ parent: { database_id: cfg.databaseId }, properties, children }) }, http);
      const j = await r.json() as { id: string; url: string };
      return { id: j.id, url: j.url, alreadyExisted: false };
    },
    async comment(id, text) { await request('https://api.notion.com/v1/comments', { method: 'POST', headers, body: JSON.stringify({ parent: { page_id: id }, rich_text: [{ text: { content: text.slice(0, 1900) } }] }) }, http); },
    async changeStatus(id, status) { await request(`https://api.notion.com/v1/pages/${id}`, { method: 'PATCH', headers, body: JSON.stringify({ properties: { [p.status]: { status: { name: status } } } }) }, http); }
  };
}
