// src/repos/tickets.mjs
// STUDY STUB: the book assumes "your existing repository" of tickets. Replace it with real database access.
const data = new Map([
  ['T-1', { id: 'T-1', ownerId: 'u1', subject: 'Plan cancellation', body: 'I want to cancel my plan today. The previous support was terrible.' }],
  ['T-2', { id: 'T-2', ownerId: 'u2', subject: 'Question about invoice', body: 'I do not understand a charge from April.' }]
]);
export const tickets = {
  async findById(id) { return data.get(String(id)) ?? null; }
};
