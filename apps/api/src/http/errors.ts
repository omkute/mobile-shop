import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';

export interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const notFoundHandler: RequestHandler = (req, res) => {
  const body: ErrorEnvelope = {
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} does not exist`,
    },
  };
  res.status(404).json(body);
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    const body: ErrorEnvelope = {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details === undefined ? {} : { details: error.details }),
      },
    };
    res.status(error.status).json(body);
    return;
  }

  if (error instanceof ZodError) {
    const body: ErrorEnvelope = {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    };
    res.status(400).json(body);
    return;
  }

  if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
    const body: ErrorEnvelope = {
      error: {
        code: 'INVALID_JSON',
        message: 'Request body is not valid JSON',
      },
    };
    res.status(400).json(body);
    return;
  }

  console.error('[api] unhandled error', error);
  const body: ErrorEnvelope = {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong',
    },
  };
  res.status(500).json(body);
};
