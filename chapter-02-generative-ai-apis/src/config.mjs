// src/config.mjs
import 'dotenv/config';
import { z } from 'zod';

const Env = z.object({
  PORT: z.coerce.number().default(3000),
  JWT_SECRET: z.string().min(16),
  OPENAI_API_KEY: z.string().min(1),
  DEFAULT_MODEL: z.string().default('gpt-6-luna'),
  DAILY_LIMIT_USD: z.coerce.number().default(5),
});

export const config = Env.parse(process.env);   // fails early if something is missing
