// src/app.mjs
import express from 'express';
import { ZodError } from 'zod';
import { aiRoutes } from './routes/ai.mjs';

export function createApp({ aiService }) {
  const app = express();
  app.use(express.json({ limit: '100kb' }));        // body size limit
  app.get('/health', (req, res) => res.json({ ok: true }));
  app.use('/v1', aiRoutes({ aiService }));            // versioning by prefix

  app.use((e, req, res, next) => {                   // centralized error handling
    if (e instanceof ZodError) return res.status(400).json({ error: 'invalid input', details: e.issues });
    const status = e.status ?? 500;
    res.status(status).json({ error: status === 500 ? 'internal error' : e.message });   // do not leak details
  });
  return app;
}
