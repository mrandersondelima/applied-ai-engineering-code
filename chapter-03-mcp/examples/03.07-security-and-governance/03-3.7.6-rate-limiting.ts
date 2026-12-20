import type { Request, Response, NextFunction } from 'express';

const windows = new Map<string, { start: number; count: number }>();

export function rateLimit(maxPerMin: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const who = (req as any).auth?.clientId ?? req.ip ?? 'anon';
    const now = Date.now();
    const w = windows.get(who);
    if (!w || now - w.start > 60_000) {
      windows.set(who, { start: now, count: 1 });
      return next();
    }
    if (++w.count > maxPerMin) {
      res.set('Retry-After', '30');
      return res.status(429).json({ error: 'Too many requests. Try again in 30 s.' });
    }
    next();
  };
}

// app.all('/mcp', auth, rateLimit(120), (req, res) => void node(req, res, req.body));
