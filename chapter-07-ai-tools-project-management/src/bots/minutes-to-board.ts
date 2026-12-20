// src/bots/minutes-to-board.ts
import type { Board, Messenger, NewTask } from '../integrations/contract.js';
import type { AuditTrail } from '../governance/audit.js';

export interface MinutesAction { id: string; description: string; owner: string | null; deadline: string | null }

export async function publishActions(o: {
  meetingId: string; minutesUrl: string; actions: MinutesAction[]; confirmedBy: string;
  board: Board; msg?: Messenger; channel?: string; people: Record<string, string>; trail: AuditTrail; dryRun?: boolean;
}) {
  const outputs: { action: string; result: 'created' | 'already-existed' | 'simulated' | 'error'; url?: string; error?: string }[] = [];
  for (const a of o.actions) {
    const task: NewTask = {
      idempotencyKey: `${o.meetingId}:${a.id}`, title: a.description.slice(0, 120), description: a.description,
      owner: a.owner ? o.people[a.owner] : undefined, dueDate: a.deadline ?? undefined, labels: ['from-meeting'], sourceUrl: o.minutesUrl
    };
    if (a.owner && !task.owner) { outputs.push({ action: a.id, result: 'error', error: `No mapping for ${a.owner}` }); continue; }      // does not create with the wrong owner
    if (o.dryRun) { outputs.push({ action: a.id, result: 'simulated' }); continue; }
    try {
      const r = await o.board.createTask(task);
      outputs.push({ action: a.id, result: r.alreadyExisted ? 'already-existed' : 'created', url: r.url });
      o.trail.record({ at: new Date().toISOString(), actor: { type: 'system', id: 'bot-minutes-to-board', triggeredBy: o.confirmedBy }, action: r.alreadyExisted ? 'task-already-existed' : 'create-task', target: r.id, inputs: { meeting: o.meetingId, action: a.id, board: o.board.name }, result: 'ok', approvedBy: o.confirmedBy });
    } catch (e) {
      outputs.push({ action: a.id, result: 'error', error: (e as Error).message });
      o.trail.record({ at: new Date().toISOString(), actor: { type: 'system', id: 'bot-minutes-to-board', triggeredBy: o.confirmedBy }, action: 'create-task', target: a.id, inputs: { meeting: o.meetingId }, result: 'error' });
    }
  }
  if (o.msg && o.channel && !o.dryRun) {
    const created = outputs.filter(s => s.result === 'created').length;
    await o.msg.send(o.channel, `Minutes ${o.meetingId} published: ${created} actions created on the board. Minutes: ${o.minutesUrl}`);
  }
  return outputs;
}
