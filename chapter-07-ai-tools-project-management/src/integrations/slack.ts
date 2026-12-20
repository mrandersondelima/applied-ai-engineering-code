// src/integrations/slack.ts
import { request, type HttpOptions } from './http.js';
import type { Messenger } from './contract.js';

export function slack(cfg: { token: string }, http: HttpOptions = {}): Messenger {
  return {
    async send(channel, text) {
      const r = await request('https://slack.com/api/chat.postMessage', { method: 'POST', headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ channel, text }) }, http);
      const j = await r.json() as { ok: boolean; error?: string };
      if (!j.ok) throw new Error(`Slack refused: ${j.error ?? 'unknown error'}`);
    }
  };
}
