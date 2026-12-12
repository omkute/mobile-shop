import type { RequestHandler } from 'express';
import { AppError } from './errors';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Rejects browser state-changing requests from origins other than the web app.
 * Requests without an Origin header (curl, server-to-server, tests) are kept
 * working; browsers always send Origin on unsafe cross-origin requests.
 */
export function createOriginGuard(allowedOrigins: string[]): RequestHandler {
  const allowed = new Set(allowedOrigins);

  return (req, _res, next) => {
    if (!STATE_CHANGING_METHODS.has(req.method)) {
      next();
      return;
    }

    const origin = req.get('origin');
    if (!origin || allowed.has(origin)) {
      next();
      return;
    }

    next(new AppError(403, 'FORBIDDEN', 'Request origin is not allowed'));
  };
}
