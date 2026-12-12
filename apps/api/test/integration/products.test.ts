import { productListSchema } from '@volt/contracts';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/http/app';
import { DrizzleProductRepository } from '../../src/infrastructure/repositories/drizzle-product-repository';
import { DrizzleUserRepository } from '../../src/infrastructure/repositories/drizzle-user-repository';
import { ScryptPasswordHasher } from '../../src/infrastructure/security/scrypt-password-hasher';
import { JoseSessionTokenIssuer } from '../../src/infrastructure/security/jose-session-token';
import { insertProduct } from '../helpers/product-fixtures';
import { createTestContext } from '../helpers/test-context';

const context = createTestContext();
const sessions = new JoseSessionTokenIssuer('test-secret-that-is-at-least-32-characters!!');
const app = createApp({
  products: new DrizzleProductRepository(context.db),
  users: new DrizzleUserRepository(context.db),
  passwordHasher: new ScryptPasswordHasher(),
  sessionTokens: sessions,
  sessionVerifier: sessions,
});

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

  it('searches q case-insensitively across brand and model', async () => {
    await insertProduct(context.db, { slug: 'iphone-15', brand: 'Apple', model: 'iPhone 15' });
    await insertProduct(context.db, { slug: 'pixel-8a', brand: 'Google', model: 'Pixel 8a' });

    const byModel = await request(app).get('/api/products?q=PIXEL').expect(200);
    expect(byModel.body.items.map((item: { slug: string }) => item.slug)).toEqual(['pixel-8a']);

    const byBrand = await request(app).get('/api/products?q=google').expect(200);
    expect(byBrand.body.items.map((item: { slug: string }) => item.slug)).toEqual(['pixel-8a']);
  });

  it('filters brand exactly and case-insensitively', async () => {
    await insertProduct(context.db, { slug: 'iphone-15', brand: 'Apple', model: 'iPhone 15' });
    await insertProduct(context.db, { slug: 'iphone-se', brand: 'Apple-ish', model: 'iPhone SE' });

    const response = await request(app).get('/api/products?brand=apple').expect(200);
    expect(response.body.items.map((item: { slug: string }) => item.slug)).toEqual(['iphone-15']);
  });

  it('applies inclusive rupee price bounds', async () => {
    await insertProduct(context.db, { slug: 'cheap', priceCents: 4_999 });
    await insertProduct(context.db, { slug: 'mid', priceCents: 7_990 });
    await insertProduct(context.db, { slug: 'expensive', priceCents: 12_999 });

    const response = await request(app).get('/api/products?minPrice=50&maxPrice=80').expect(200);
    expect(response.body.items.map((item: { slug: string }) => item.slug)).toEqual(['mid']);
  });

  it('sorts by price in both directions with deterministic ties', async () => {
    await insertProduct(context.db, {
      id: '00000000-0000-4000-8000-000000000001',
      slug: 'low',
      priceCents: 10_000,
      createdAt: new Date('2026-12-01T00:00:00Z'),
    });
    await insertProduct(context.db, {
      id: '00000000-0000-4000-8000-000000000002',
      slug: 'high-a',
      priceCents: 20_000,
      createdAt: new Date('2026-12-02T00:00:00Z'),
    });
    await insertProduct(context.db, {
      id: '00000000-0000-4000-8000-000000000003',
      slug: 'high-b',
      priceCents: 20_000,
      createdAt: new Date('2026-12-03T00:00:00Z'),
    });

    const asc = await request(app).get('/api/products?sort=price_asc').expect(200);
    expect(asc.body.items.map((item: { slug: string }) => item.slug)).toEqual([
      'low',
      'high-a',
      'high-b',
    ]);

    const desc = await request(app).get('/api/products?sort=price_desc').expect(200);
    expect(desc.body.items.map((item: { slug: string }) => item.slug)).toEqual([
      'high-b',
      'high-a',
      'low',
    ]);
  });

  it('combines filters with AND and reports filtered pagination', async () => {
    await insertProduct(context.db, {
      slug: 'a',
      brand: 'Apple',
      model: 'iPhone 15',
      priceCents: 79_900,
    });
    await insertProduct(context.db, {
      slug: 'b',
      brand: 'Apple',
      model: 'iPhone 16',
      priceCents: 89_900,
    });
    await insertProduct(context.db, {
      slug: 'c',
      brand: 'Google',
      model: 'Pixel 9',
      priceCents: 79_900,
    });

    const response = await request(app)
      .get('/api/products?q=iPhone&brand=Apple&maxPrice=900&sort=newest&page=1&pageSize=1')
      .expect(200);

    expect(response.body.items.map((item: { slug: string }) => item.slug)).toEqual(['b']);
    expect(response.body).toMatchObject({ total: 2, totalPages: 2, page: 1, pageSize: 1 });
  });

  it('treats q wildcards as literal substrings', async () => {
    await insertProduct(context.db, { slug: 'percent', brand: 'Apple', model: 'Phone 100%' });
    await insertProduct(context.db, { slug: 'other', brand: 'Apple', model: 'Phone 200' });

    const response = await request(app).get('/api/products?q=100%25').expect(200);
    expect(response.body.items.map((item: { slug: string }) => item.slug)).toEqual(['percent']);
  });

  it('treats blank optional filters as omitted', async () => {
    await insertProduct(context.db, { slug: 'iphone-15', brand: 'Apple', model: 'iPhone 15' });

    const response = await request(app).get('/api/products?q=&brand=').expect(200);
    expect(response.body.total).toBe(1);
  });

  it('keeps archived products out of filtered results', async () => {
    await insertProduct(context.db, { slug: 'active', status: 'ACTIVE' });
    await insertProduct(context.db, { slug: 'archived', status: 'ARCHIVED' });

    const response = await request(app).get('/api/products?q=phone').expect(200);
    expect(response.body.items.map((item: { slug: string }) => item.slug)).toEqual(['active']);
  });

  it('returns an active product by slug with all fields', async () => {
    await insertProduct(context.db, {
      slug: 'detail-phone',
      brand: 'Apple',
      model: 'Detail Phone',
      description: 'Full description',
      priceCents: 12_345_67,
      stock: 4,
    });

    const response = await request(app).get('/api/products/detail-phone').expect(200);
    expect(response.body).toMatchObject({
      slug: 'detail-phone',
      brand: 'Apple',
      model: 'Detail Phone',
      description: 'Full description',
      price: { amountCents: 12_345_67, currency: 'INR' },
      stock: 4,
    });
    expect(response.body.specs).toBeDefined();
  });

  it('returns 404 for missing or non-active product detail', async () => {
    await insertProduct(context.db, { slug: 'archived-phone', status: 'ARCHIVED' });

    const missing = await request(app).get('/api/products/does-not-exist').expect(404);
    expect(missing.body).toMatchObject({ error: { code: 'NOT_FOUND' } });

    const archived = await request(app).get('/api/products/archived-phone').expect(404);
    expect(archived.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  it('rejects invalid sort', async () => {
    const response = await request(app).get('/api/products?sort=cheap').expect(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('rejects invalid page', async () => {
    const response = await request(app).get('/api/products?page=0').expect(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('rejects malformed or high-precision prices', async () => {
    const response = await request(app).get('/api/products?minPrice=1.234').expect(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('rejects reversed price ranges', async () => {
    const response = await request(app).get('/api/products?minPrice=100&maxPrice=50').expect(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('includes rows exactly equal to inclusive price bounds', async () => {
    await insertProduct(context.db, { slug: 'low', priceCents: 5_000 });
    await insertProduct(context.db, { slug: 'mid', priceCents: 7_500 });
    await insertProduct(context.db, { slug: 'high', priceCents: 10_000 });

    const both = await request(app).get('/api/products?minPrice=50&maxPrice=100').expect(200);
    expect(both.body.items.map((item: { slug: string }) => item.slug).sort()).toEqual([
      'high',
      'low',
      'mid',
    ]);

    const minOnly = await request(app).get('/api/products?minPrice=75').expect(200);
    expect(minOnly.body.items.map((item: { slug: string }) => item.slug).sort()).toEqual([
      'high',
      'mid',
    ]);

    const maxOnly = await request(app).get('/api/products?maxPrice=50').expect(200);
    expect(maxOnly.body.items.map((item: { slug: string }) => item.slug)).toEqual(['low']);
  });

  it('rejects nonnumeric and negative prices', async () => {
    const nonnumeric = await request(app).get('/api/products?minPrice=abc').expect(400);
    expect(nonnumeric.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });

    const negative = await request(app).get('/api/products?minPrice=-1').expect(400);
    expect(negative.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('treats underscore and backslash in q as literals', async () => {
    await insertProduct(context.db, { slug: 'underscore', brand: 'A_B', model: 'Phone' });
    await insertProduct(context.db, { slug: 'backslash', brand: 'A\\B', model: 'Phone' });
    await insertProduct(context.db, { slug: 'other', brand: 'AXB', model: 'Phone' });

    const underscore = await request(app).get('/api/products?q=A_B').expect(200);
    expect(underscore.body.items.map((item: { slug: string }) => item.slug)).toEqual([
      'underscore',
    ]);

    const backslash = await request(app).get('/api/products?q=A%5CB').expect(200);
    expect(backslash.body.items.map((item: { slug: string }) => item.slug)).toEqual(['backslash']);
  });

  it('breaks newest-sort ties deterministically by id', async () => {
    const sameTime = new Date('2026-12-01T00:00:00Z');
    await insertProduct(context.db, {
      id: '00000000-0000-4000-8000-000000000002',
      slug: 'b',
      createdAt: sameTime,
    });
    await insertProduct(context.db, {
      id: '00000000-0000-4000-8000-000000000001',
      slug: 'a',
      createdAt: sameTime,
    });

    const response = await request(app).get('/api/products?sort=newest').expect(200);
    expect(response.body.items.map((item: { slug: string }) => item.slug)).toEqual(['b', 'a']);
  });

  it('returns an empty page with correct metadata when out of range', async () => {
    await insertProduct(context.db, { slug: 'only' });

    const response = await request(app).get('/api/products?page=5&pageSize=12').expect(200);
    expect(response.body).toMatchObject({
      items: [],
      page: 5,
      pageSize: 12,
      total: 1,
      totalPages: 1,
    });
  });
});
