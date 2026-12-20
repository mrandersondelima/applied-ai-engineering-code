// src/crm/crmApi.ts
// STUDY STUB: the book assumes an HTTP client for your CRM's official API.
// Replace it with the real client; here the data lives in memory so the server can run and be tested.
export interface Account { id: string; name: string; plan: string; owner: string }
const accounts: Account[] = [
  { id: 'C-1001', name: 'Acme Corp', plan: 'enterprise', owner: 'ana' },
  { id: 'C-1002', name: 'Sunrise Bakery', plan: 'basic', owner: 'bruno' }
];
const notes: Array<{ id: string; accountId: string; note: string; author: string; origin: string }> = [];

export const crmApi = {
  async searchAccounts(query: string, options: { limit: number; requester: string }): Promise<Account[]> {
    const q = query.toLowerCase();
    return accounts.filter(a => a.name.toLowerCase().includes(q) || a.id.toLowerCase() === q).slice(0, options.limit);
  },
  async createNote(accountId: string, note: string, meta: { author: string; origin: string }): Promise<string> {
    const id = `N-${notes.length + 1}`;
    notes.push({ id, accountId, note, ...meta });
    return id;
  }
};
