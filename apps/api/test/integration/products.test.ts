import { productListSchema } from '@volt/contracts';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/http/app';
import { DrizzleProductRepository } from '../../src/infrastructure/repositories/drizzle-product-repository';
import { insertProduct } from '../helpers/product-fixtures';
import { createTestContext } from '../helpers/test-context';

const context = createTestContext();
const app = createApp({ products: new DrizzleProductRepository(context.db) });

describe('GET /api/products', () => {
  beforeEach(async () => {
    await context.reset();
  });

  afterAll(async () => {
    await context.close();
  });

  it('returns only active products, newest first', async () => {
    await insertProduct(context.db, {
      slug: 'iphone-15',
      model: 'iPhone 15',
      createdAt: new Date('2026-12-08T00:00:00Z'),
    });
    await insertProduct(context.db, {
      slug: 'galaxy-s24',
      brand: 'Samsung',
      model: 'Galaxy S24',
      createdAt: new Date('2026-12-09T00:00:00Z'),
    });
    await insertProduct(context.db, {
      slug: 'archived-phone',
      status: 'ARCHIVED',
      createdAt: new Date('2026-12-10T00:00:00Z'),
    });
    await insertProduct(context.db, { slug: 'draft-phone', status: 'DRAFT' });

    const response = await request(app).get('/api/products').expect(200);
    const body = productListSchema.parse(response.body);

    expect(body.items.map((item) => item.slug)).toEqual(['galaxy-s24', 'iphone-15']);
    expect(body.total).toBe(2);
    expect(body.totalPages).toBe(1);
    expect(body.items[0]?.price).toEqual({ amountCents: 7_990_000, currency: 'INR' });
  });

  it('paginates the active catalog', async () => {
    await insertProduct(context.db, {
      slug: 'oldest',
      createdAt: new Date('2026-12-01T00:00:00Z'),
    });
    await insertProduct(context.db, {
      slug: 'middle',
      createdAt: new Date('2026-12-02T00:00:00Z'),
    });
    await insertProduct(context.db, {
      slug: 'newest',
      createdAt: new Date('2026-12-03T00:00:00Z'),
    });

    const response = await request(app).get('/api/products?page=2&pageSize=2').expect(200);
    const body = productListSchema.parse(response.body);

    expect(body.items.map((item) => item.slug)).toEqual(['oldest']);
    expect(body).toMatchObject({ page: 2, pageSize: 2, total: 3, totalPages: 2 });
  });

  it('rejects invalid pagination with a single error envelope', async () => {
    const response = await request(app).get('/api/products?pageSize=51').expect(400);

    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
    expect(response.body.error.details).toEqual([
      { path: 'pageSize', message: expect.any(String) },
    ]);
  });
});
