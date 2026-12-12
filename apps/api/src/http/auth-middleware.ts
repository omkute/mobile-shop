import type { RequestHandler } from 'express';
import type { SessionTokenPayload, SessionTokenVerifier } from '../application/ports/session-token';
import { AppError } from './errors';
import { SESSION_COOKIE_NAME } from './session-cookie';

declare global {
  namespace Express {
    interface Request {
      user?: SessionTokenPayload;
    }
  }
}

function unauthenticated(): AppError {
  return new AppError(401, 'UNAUTHENTICATED', 'Authentication required');
}

export function createRequireAuth(verifier: SessionTokenVerifier): RequestHandler {
  return async (req, _res, next) => {
    const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    if (!token) {
      next(unauthenticated());
      return;
    }

    const payload = await verifier.verify(token);
    if (!payload) {
      next(unauthenticated());
      return;
    }

    req.user = payload;
    next();
  };
}

export function requireRole(role: SessionTokenPayload['role']): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(unauthenticated());
      return;
    }

    if (req.user.role !== role) {
      next(new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action'));
      return;
    }

    next();
  };
}
