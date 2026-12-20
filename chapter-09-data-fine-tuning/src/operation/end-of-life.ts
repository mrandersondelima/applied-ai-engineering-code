// src/operation/end-of-life.ts
export const daysUntilEndOfLife = (endISO: string, today: Date = new Date()): number => Math.ceil((Date.parse(endISO) - today.getTime()) / 86_400_000);

export type MigrationStatus = 'ok' | 'plan' | 'migrate_now' | 'expired';
/** `migrationDays`: how long the migration usually takes (with slack). */
export function migrationStatus(daysLeft: number, migrationDays: number): MigrationStatus {
  if (daysLeft <= 0) return 'expired';
  if (daysLeft <= migrationDays) return 'migrate_now';
  if (daysLeft <= migrationDays * 2) return 'plan';
  return 'ok';
}
// migrationStatus(100, 60) = 'plan'; migrationStatus(50, 60) = 'migrate_now'; migrationStatus(200, 60) = 'ok'
