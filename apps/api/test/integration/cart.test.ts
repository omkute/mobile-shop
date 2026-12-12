import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/http/app';
import { DrizzleProductRepository } from '../../src/infrastructure/repositories/drizzle-product-repository';
import { DrizzleUserRepository } from '../../src/infrastructure/repositories/drizzle-user-repository';
import { JoseSessionTokenIssuer } from '../../src/infrastructure/security/jose-session-token';
import { ScryptPasswordHasher } from '../../src/infrastructure/security/scrypt-password-hasher';
import { createTestContext } from '../helpers/test-context';
import { insertProduct } from '../helpers/product-fixtures';

const context = createTestContext();
const sessions = new JoseSessionTokenIssuer('test-secret-that-is-at-least-32-characters!!');
const app = createApp({
  products: new DrizzleProductRepository(context.db),
  users: new DrizzleUserRepository(context.db),
  passwordHasher: new ScryptPasswordHasher(),
  sessionTokens: sessions,
  sessionVerifier: sessions,
  cookieSecure: false,
});

async function registerAndLogin(email = 'ada@example.com'): Promise<string> {
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Ada Lovelace', email, password: 'password123' })
    .expect(201);
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'password123' })
    .expect(200);
  const setCookie = response.headers['set-cookie'] as unknown as string[];
  return (setCookie[0] ?? '').split(';')[0] ?? '';
}

async function loginAs(email: string): Promise<string> {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'password123' })
    .expect(200);
  const setCookie = response.headers['set-cookie'] as unknown as string[];
  return (setCookie[0] ?? '').split(';')[0] ?? '';
}

describe('Cart', () => {
  beforeEach(async () => {
    await context.reset();
  });

  afterAll(async () => {
    await context.close();
  });

  it('requires authentication for cart endpoints', async () => {
    const product = await insertProduct(context.db, { stock: 5 });
    await request(app).get('/api/cart').expect(401);
    await request(app)
      .post('/api/cart/items')
      .send({ productId: product.id, quantity: 1 })
      .expect(401);
    await request(app).patch(`/api/cart/items/${product.id}`).send({ quantity: 2 }).expect(401);
    await request(app).delete(`/api/cart/items/${product.id}`).expect(401);
  });

  it('returns an empty cart for a new user', async () => {
    const cookie = await registerAndLogin();
    const response = await request(app).get('/api/cart').set('Cookie', cookie).expect(200);
    expect(response.body).toEqual({
      items: [],
      total: { amountCents: 0, currency: 'INR' },
    });
  });

  it('adds a product to the cart with live pricing', async () => {
    const cookie = await registerAndLogin();
    const product = await insertProduct(context.db, { priceCents: 7_990_000, stock: 5 });
    const response = await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: product.id, quantity: 2 })
      .expect(200);

    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0]).toMatchObject({
      productId: product.id,
      quantity: 2,
      product: { id: product.id, price: { amountCents: 7_990_000 } },
      unitPrice: { amountCents: 7_990_000, currency: 'INR' },
      lineTotal: { amountCents: 15_980_000, currency: 'INR' },
    });
    expect(response.body.total).toEqual({ amountCents: 15_980_000, currency: 'INR' });
  });

  it('increments quantity when adding the same product', async () => {
    const cookie = await registerAndLogin();
    const product = await insertProduct(context.db, { stock: 10, priceCents: 1_000_00 });
    await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: product.id, quantity: 2 })
      .expect(200);
    const response = await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: product.id, quantity: 3 })
      .expect(200);

    expect(response.body.items[0].quantity).toBe(5);
    expect(response.body.total).toEqual({ amountCents: 5_000_00, currency: 'INR' });
  });

  it('recomputes cart totals from current catalog prices on every read', async () => {
    const cookie = await registerAndLogin();
    const product = await insertProduct(context.db, { priceCents: 1_000_00, stock: 10 });
    await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: product.id, quantity: 2 })
      .expect(200);

    const { products } = await import('../../src/db/schema');
    const { eq } = await import('drizzle-orm');
    await context.db
      .update(products)
      .set({ priceCents: 2_000_00 })
      .where(eq(products.id, product.id));

    const response = await request(app).get('/api/cart').set('Cookie', cookie).expect(200);
    expect(response.body.items[0].unitPrice.amountCents).toBe(2_000_00);
    expect(response.body.items[0].lineTotal.amountCents).toBe(4_000_00);
    expect(response.body.total.amountCents).toBe(4_000_00);
  });

  it('validates quantity bounds', async () => {
    const cookie = await registerAndLogin();
    const product = await insertProduct(context.db, { stock: 10 });
    await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: product.id, quantity: 0 })
      .expect(400);
    await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: product.id, quantity: 11 })
      .expect(400);
    await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: product.id, quantity: 1 })
      .expect(200);
    await request(app)
      .patch(`/api/cart/items/${product.id}`)
      .set('Cookie', cookie)
      .send({ quantity: 11 })
      .expect(400);
    await request(app)
      .patch(`/api/cart/items/${product.id}`)
      .set('Cookie', cookie)
      .send({ quantity: -1 })
      .expect(400);
  });

  it('returns 409 when quantity exceeds available stock', async () => {
    const cookie = await registerAndLogin();
    const product = await insertProduct(context.db, { stock: 3, priceCents: 1_000_00 });
    const response = await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: product.id, quantity: 4 })
      .expect(409);
    expect(response.body).toMatchObject({ error: { code: 'INSUFFICIENT_STOCK' } });
    expect(
      response.body.error.details?.availableStock ?? response.body.error.details?.available,
    ).toBeDefined();

    await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: product.id, quantity: 2 })
      .expect(200);
    const second = await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: product.id, quantity: 2 })
      .expect(409);
    expect(second.body).toMatchObject({ error: { code: 'INSUFFICIENT_STOCK' } });
  });

  it('enforces a maximum of 20 distinct products', async () => {
    const cookie = await registerAndLogin();
    const products = [];
    for (let i = 0; i < 20; i += 1) {
      const p = await insertProduct(context.db, { slug: `phone-${i}-${crypto.randomUUID()}` });
      products.push(p);
      await request(app)
        .post('/api/cart/items')
        .set('Cookie', cookie)
        .send({ productId: p.id, quantity: 1 })
        .expect(200);
    }
    const extra = await insertProduct(context.db, { slug: `phone-extra-${crypto.randomUUID()}` });
    const response = await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: extra.id, quantity: 1 })
      .expect(409);
    expect(response.body).toMatchObject({ error: { code: 'CART_FULL' } });
  });

  it('returns 404 for missing or archived products', async () => {
    const cookie = await registerAndLogin();
    const archived = await insertProduct(context.db, { status: 'ARCHIVED', stock: 5 });
    await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: archived.id, quantity: 1 })
      .expect(404);
    await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: crypto.randomUUID(), quantity: 1 })
      .expect(404);
  });

  it('updates quantity and removes the line when set to 0', async () => {
    const cookie = await registerAndLogin();
    const product = await insertProduct(context.db, { stock: 10 });
    await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: product.id, quantity: 3 })
      .expect(200);

    const updated = await request(app)
      .patch(`/api/cart/items/${product.id}`)
      .set('Cookie', cookie)
      .send({ quantity: 5 })
      .expect(200);
    expect(updated.body.items[0].quantity).toBe(5);

    const emptied = await request(app)
      .patch(`/api/cart/items/${product.id}`)
      .set('Cookie', cookie)
      .send({ quantity: 0 })
      .expect(200);
    expect(emptied.body.items).toHaveLength(0);
    expect(emptied.body.total.amountCents).toBe(0);
  });

  it('returns 404 when updating or deleting a missing line', async () => {
    const cookie = await registerAndLogin();
    const product = await insertProduct(context.db, { stock: 10 });
    await request(app)
      .patch(`/api/cart/items/${product.id}`)
      .set('Cookie', cookie)
      .send({ quantity: 1 })
      .expect(404);
    await request(app).delete(`/api/cart/items/${product.id}`).set('Cookie', cookie).expect(404);
  });

  it('deletes a line cleanly', async () => {
    const cookie = await registerAndLogin();
    const p1 = await insertProduct(context.db, { slug: `phone-del-1-${crypto.randomUUID()}` });
    const p2 = await insertProduct(context.db, { slug: `phone-del-2-${crypto.randomUUID()}` });
    await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: p1.id, quantity: 1 })
      .expect(200);
    await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookie)
      .send({ productId: p2.id, quantity: 1 })
      .expect(200);
    const response = await request(app)
      .delete(`/api/cart/items/${p1.id}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0].productId).toBe(p2.id);
  });

  it('isolates carts between users', async () => {
    const cookieA = await registerAndLogin('a@example.com');
    const cookieB = await registerAndLogin('b@example.com');
    const product = await insertProduct(context.db, { stock: 10 });
    await request(app)
      .post('/api/cart/items')
      .set('Cookie', cookieA)
      .send({ productId: product.id, quantity: 2 })
      .expect(200);
    const cartB = await request(app).get('/api/cart').set('Cookie', cookieB).expect(200);
    expect(cartB.body.items).toHaveLength(0);
    const cartA = await request(app).get('/api/cart').set('Cookie', cookieA).expect(200);
    expect(cartA.body.items).toHaveLength(1);
  });
});
