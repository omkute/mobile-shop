import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { ProductRepository } from '../../src/application/ports/product-repository';
import { createApp } from '../../src/http/app';

const noProducts: ProductRepository = {
  async findActivePage() {
    return { items: [], total: 0 };
  },
  async findActiveBySlug() {
    return null;
  },
};

const app = createApp({ products: noProducts });

describe('app plumbing', () => {
  it('reports health without touching the database', async () => {
    const response = await request(app).get('/api/health').expect(200);

    expect(response.body).toEqual({ status: 'ok' });
  });

  it('returns the error envelope for unknown routes', async () => {
    const response = await request(app).get('/api/does-not-exist').expect(404);

    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route GET /api/does-not-exist does not exist',
      },
    });
  });
});
