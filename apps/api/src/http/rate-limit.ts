import type { RequestHandler } from 'express';
import { AppError } from './errors';

export interface RateLimitOptions {
  windowMs: number;
  max: number;
}

interface Counter {
  count: number;
  resetAt: number;
}

/**
 * In-memory fixed-window limiter for a single process. Keys combine the client
 * address and request path so login and registration have separate budgets.
 */
export function createRateLimiter({ windowMs, max }: RateLimitOptions): RequestHandler {
  const counters = new Map<string, Counter>();

  return (req, res, next) => {
    const now = Date.now();
    const key = `${req.ip ?? 'unknown'}:${req.baseUrl}${req.path}`;
    const current = counters.get(key);

    if (!current || current.resetAt <= now) {
      counters.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (current.count >= max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      next(new AppError(429, 'RATE_LIMITED', 'Too many attempts. Please try again later.'));
      return;
    }

    current.count += 1;

    if (counters.size > 10_000) {
      for (const [counterKey, counter] of counters) {
        if (counter.resetAt <= now) counters.delete(counterKey);
      }
    }

    next();
  };
}
