// src/auth.mjs
import jwt from 'jsonwebtoken';
import { config } from './config.mjs';

export function requireLogin(req, res, next) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'missing token' });
  try {
    req.user = jwt.verify(token, config.JWT_SECRET);   // { sub, role, ... }
    next();
  } catch {
    res.status(401).json({ error: 'invalid or expired token' });
  }
}

export const sign = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, config.JWT_SECRET, { expiresIn: '1h' });
