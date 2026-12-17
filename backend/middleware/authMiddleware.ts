import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../models/User';
import { dataStore } from '../services/dataStore';
import { verifyAuthToken } from '../utils/jwt';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: UserRole;
    email: string;
    name: string;
  };
}

export function extractTokenFromRequest(req: Request): { token: string | null; viaCookie: boolean } {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, viaCookie: false };
  }

  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const parts = cookieHeader.split(';').map((c) => c.trim());
    const match = parts.find((p) => p.startsWith('nc_token='));
    if (match) {
      const token = decodeURIComponent(match.slice('nc_token='.length));
      if (token) return { token, viaCookie: true };
    }
  }

  return { token: null, viaCookie: false };
}

export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const { token, viaCookie } = extractTokenFromRequest(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  // CSRF check for cookie-authenticated state-changing requests
  const mutatingMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
  if (viaCookie && mutatingMethods.includes(req.method.toUpperCase())) {
    const requestedWith = req.headers['x-requested-with'];
    const origin = req.headers.origin;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    let originHostMatches = false;
    if (origin && host) {
      try {
        originHostMatches = new URL(origin).host === host;
      } catch {
        originHostMatches = false;
      }
    }
    if (!requestedWith && !originHostMatches) {
      return res.status(403).json({ error: 'CSRF validation failed' });
    }
  }

  const payload = verifyAuthToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }

  const user = await dataStore.findUserById(payload.userId);
  if (!user) {
    return res.status(401).json({ error: 'Account no longer exists' });
  }

  req.user = {
    id: user.id,
    role: user.role,
    email: user.email,
    name: user.name,
  };

  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Requires ${roles.join(' or ')} role` });
    }
    next();
  };
}
