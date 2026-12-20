// src/governance/lint-board.ts
export interface Ticket {
  id: string; title: string; type: 'story' | 'bug' | 'task' | 'epic';
  description: string; owner?: string; points?: number; status: 'backlog' | 'ready-for-dev' | 'in-progress' | 'in-review' | 'done';
  acceptanceCriteria?: string[]; createdAt: string; updatedAt: string; blockedBy?: string[]; parent?: string; labels?: string[];
}
export interface Finding { rule: string; ticket: string; severity: 'info' | 'warning' | 'error'; message: string }

const days = (from: string, to: string) => Math.floor((new Date(to).getTime() - new Date(from).getTime()) / 86_400_000);

export function lintBoard(tickets: Ticket[], today: string): Finding[] {
  const a: Finding[] = []; const ids = new Set(tickets.map(t => t.id));
  for (const t of tickets) {
    const add = (rule: string, severity: Finding['severity'], message: string) => a.push({ rule, ticket: t.id, severity, message });
    if (t.title.trim().length < 8) add('short-title', 'warning', 'Title too short to be understood out of context');
    if (t.type === 'story' && !(t.acceptanceCriteria?.length)) add('no-criteria', t.status === 'backlog' ? 'info' : 'error', 'Story without acceptance criteria' + (t.status === 'backlog' ? '' : ' already in flow'));
    if (['in-progress', 'in-review'].includes(t.status) && !t.owner) add('no-owner', 'error', 'Item in progress without an owner');
    if (t.type !== 'epic' && t.status !== 'backlog' && t.points === undefined) add('no-estimate', 'warning', 'Item in flow without an estimate');
    if (t.points !== undefined && t.points > 13) add('too-large', 'warning', `${t.points} points: consider splitting`);
    if (t.status === 'in-progress' && days(t.updatedAt, today) > 5) add('stalled', 'warning', `No update for ${days(t.updatedAt, today)} days`);
    if (t.status === 'done' && t.blockedBy?.length) add('done-blocked', 'error', 'Done, but still points to blockers');
    for (const b of t.blockedBy ?? []) if (!ids.has(b)) add('missing-blocker', 'error', `Blocker points to ${b}, which does not exist`);
    if (t.parent && !ids.has(t.parent)) add('missing-parent', 'error', `Parent ${t.parent} does not exist`);
    if (/\b(urgent|asap)\b/i.test(t.title)) add('urgent-title', 'info', 'Urgency in the title: use priority or a label');
  }
  // Circular dependencies
  const graph = new Map(tickets.map(t => [t.id, t.blockedBy ?? []] as const)); const visited = new Set<string>(), stack = new Set<string>();
  const dfs = (id: string): boolean => { if (stack.has(id)) return true; if (visited.has(id) || !graph.has(id)) return false; visited.add(id); stack.add(id); for (const p of graph.get(id)!) if (dfs(p)) return true; stack.delete(id); return false; };
  for (const t of tickets) if (dfs(t.id)) { a.push({ rule: 'cycle', ticket: t.id, severity: 'error', message: 'Circular blocking dependency' }); break; }
  return a;
}
