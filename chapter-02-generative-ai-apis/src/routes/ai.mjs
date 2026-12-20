// src/routes/ai.mjs
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { requireLogin } from '../auth.mjs';

export function aiRoutes({ aiService }) {
  const r = Router();
  r.use(requireLogin);
  r.use(rateLimit({
    windowMs: 60_000, limit: 10,                         // 10 calls/min per user
    keyGenerator: req => req.user.sub,
    message: { error: 'too many requests, try again shortly' },
  }));

  r.post('/tickets/:id/analysis', async (req, res, next) => {
    try {
      const id = z.coerce.number().int().positive().parse(req.params.id);
      res.json(await aiService.analyze(id, req.user));
    } catch (e) { next(e); }
  });
  return r;
}
