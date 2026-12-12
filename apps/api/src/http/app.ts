import express, { type Express } from 'express';
import type { ProductRepository } from '../application/ports/product-repository';
import { errorHandler, notFoundHandler } from './errors';
import { createProductRoutes } from './routes/products';

export interface AppDependencies {
  products: ProductRepository;
}

export function createApp({ products }: AppDependencies): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/products', createProductRoutes({ products }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
