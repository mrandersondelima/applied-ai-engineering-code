// packages/core/src/config.ts
import { z } from 'zod';

const ConfigSchema = z.object({
  MODEL_API_KEY: z.string().min(1).optional(),   // optional: tests use a fake model
  MODEL_NAME: z.string().default('default-model'),
  EMBEDDING_MODEL: z.string().default('default-embedding'),
  DATABASE_URL: z.string().url().optional(),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info')
});
export type Config = z.infer<typeof ConfigSchema>;

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const r = ConfigSchema.safeParse(env);
  if (!r.success) {
    // Never print values: only the names of the invalid fields
    const fields = r.error.issues.map(i => i.path.join('.')).join(', ');
    throw new Error(`Invalid configuration: ${fields}`);
  }
  return r.data;
}
