// src/legacy/erpAdapter.ts
// STUDY STUB: the book assumes an adapter that wraps the ERP's SOAP service and returns JSON.
// Replace it with the real integration (with timeout and cache); here the data lives in memory.
const stock = new Map<string, { available: number; daysRestock: number }>([
  ['COFFEE-500G', { available: 120, daysRestock: 7 }],
  ['FILTER-V60', { available: 0, daysRestock: 14 }]
]);
export const erp = {
  async balance(sku: string): Promise<{ available: number; daysRestock: number } | null> {
    return stock.get(sku) ?? null;
  }
};
