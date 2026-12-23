import type { Request, Response, NextFunction } from 'express';
import { db } from '../storage/jsonStore.js';
import type { User } from '../types.js';
import { hashToken } from '../utils/crypto.js';

export interface AuthedRequest extends Request {
  user?: User;
  sessionTokenHash?: string;
}

export function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    for (const part of cookieHeader.split(';')) {
      const [key, ...rest] = part.trim().split('=');
      if (key === 'gurupay_session') {
        return decodeURIComponent(rest.join('='));
      }
    }
  }
  return null;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const rawToken = extractBearerToken(req);
  if (!rawToken) {
    res.status(401).json({ status: 'error', message: 'Authentication required. Please sign in.' });
    return;
  }

  const tokenHash = hashToken(rawToken);
  const store = db.read();
  const session = store.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session) {
    res.status(401).json({ status: 'error', message: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  if (new Date(session.expiresAt).getTime() < Date.now()) {
    res.status(401).json({ status: 'error', message: 'Session expired. Please sign in again.' });
    return;
  }

  const user = store.users.find((u) => u.id === session.userId);
  if (!user) {
    res.status(401).json({ status: 'error', message: 'Account not found.' });
    return;
  }

  session.lastActiveAt = new Date().toISOString();
  req.user = user;
  req.sessionTokenHash = tokenHash;
  next();
}

export function sanitizeUser(user: User) {
  const { passwordHash, passwordSalt, ...safe } = user;
  return safe;
}
