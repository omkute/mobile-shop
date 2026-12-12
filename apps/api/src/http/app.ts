import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import type { ProductRepository } from '../application/ports/product-repository';
import type { PasswordHasher } from '../application/ports/password-hasher';
import type { SessionTokenIssuer, SessionTokenVerifier } from '../application/ports/session-token';
import type { UserRepository } from '../application/ports/user-repository';
import { errorHandler, notFoundHandler } from './errors';
import { createOriginGuard } from './origin-guard';
import { createAuthRoutes } from './routes/auth';
import { createProductRoutes } from './routes/products';

export interface AppDependencies {
  products: ProductRepository;
  users: UserRepository;
  passwordHasher: PasswordHasher;
  sessionTokens: SessionTokenIssuer;
  sessionVerifier: SessionTokenVerifier;
  cookieSecure?: boolean;
  allowedOrigins?: string[];
}

export function createApp(deps: AppDependencies): Express {
  const {
    products,
    users,
    passwordHasher,
    sessionTokens,
    sessionVerifier,
    cookieSecure = false,
    allowedOrigins = ['http://localhost:3002'],
  } = deps;
  const app = express();

  app.disable('x-powered-by');
  app.use(cookieParser());
  app.use(express.json({ limit: '100kb' }));
  app.use(createOriginGuard(allowedOrigins));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/products', createProductRoutes({ products }));

  app.use(
    '/api/auth',
    createAuthRoutes({
      users,
      passwordHasher,
      sessionTokens,
      sessionVerifier,
      cookieSecure,
    }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
