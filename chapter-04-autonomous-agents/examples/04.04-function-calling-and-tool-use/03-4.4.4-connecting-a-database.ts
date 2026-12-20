import { DatabaseSync } from 'node:sqlite';   // Node 22+
const db = new DatabaseSync('sales.db', { readOnly: true });

const Args = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/, 'Format YYYY-MM') });
export const salesForMonth: Tool<typeof Args> = {
  name: 'sales-for-month',
  description: 'Total sales and number of orders for a month (YYYY-MM). Read-only.',
  args: Args,
  async run({ month }) {
    const row: any = db.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(total_cents),0) AS t FROM orders WHERE substr(created_at,1,7) = ?").get(month);
    return `${row.n} orders, total $${(row.t / 100).toFixed(2)}`;
  }
};
