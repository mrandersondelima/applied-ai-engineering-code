// src/meeting/followup.ts
export interface ConfirmedAction { id: string; description: string; owner: string; deadline: string; meetingId: string; status: 'open' | 'done' | 'canceled' }

export function pendingForAgenda(actions: ConfirmedAction[], today: string) {
  const open = actions.filter(a => a.status === 'open');
  return {
    overdue: open.filter(a => a.deadline < today).sort((a, b) => a.deadline.localeCompare(b.deadline)),
    dueIn3Days: open.filter(a => a.deadline >= today && (new Date(a.deadline).getTime() - new Date(today).getTime()) / 86_400_000 <= 3),
    others: open.filter(a => a.deadline > today)
  };
}

/** Individual reminder: only data from the owner themselves. */
export const reminder = (a: ConfirmedAction) => `Hi ${a.owner}! Reminder: "${a.description}" (agreed in ${a.meetingId}) is due on ${a.deadline}. Do you need help or to adjust the deadline?`;
