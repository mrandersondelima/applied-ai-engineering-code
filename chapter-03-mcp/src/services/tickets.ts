// src/services/tickets.ts
export type Priority = 'low' | 'medium' | 'high';
export type Status = 'open' | 'in_progress' | 'resolved';
export interface Ticket {
  id: number; owner: string; title: string; description: string;
  priority: Priority; status: Status; createdAt: string;
}

const tickets: Ticket[] = [
  { id: 1, owner: 'ana', title: 'Printer offline', description: 'Room 3', priority: 'medium', status: 'open', createdAt: '2026-12-01' },
  { id: 2, owner: 'bruno', title: 'Slow VPN', description: 'Since Monday', priority: 'high', status: 'in_progress', createdAt: '2026-12-03' }
];
let nextId = 3;

export const ticketService = {
  list(owner: string, status?: Status): Ticket[] {
    return tickets.filter(t => t.owner === owner && (!status || t.status === status));
  },
  get(owner: string, id: number): Ticket | undefined {
    return tickets.find(t => t.id === id && t.owner === owner);   // wrong owner => does not exist
  },
  create(owner: string, d: { title: string; description: string; priority: Priority }): Ticket {
    const t: Ticket = { id: nextId++, owner, ...d, status: 'open', createdAt: new Date().toISOString().slice(0, 10) };
    tickets.push(t);
    return t;
  },
  resolve(owner: string, id: number): Ticket | undefined {
    const t = this.get(owner, id);
    if (t) t.status = 'resolved';
    return t;
  }
};
