import { authUserSchema } from '@volt/contracts';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/http/app';
import { DrizzleProductRepository } from '../../src/infrastructure/repositories/drizzle-product-repository';
import { DrizzleUserRepository } from '../../src/infrastructure/repositories/drizzle-user-repository';
import { ScryptPasswordHasher } from '../../src/infrastructure/security/scrypt-password-hasher';
import { JoseSessionTokenIssuer } from '../../src/infrastructure/security/jose-session-token';
import { createTestContext } from '../helpers/test-context';

const context = createTestContext();
const hasher = new ScryptPasswordHasher();
const tokens = new JoseSessionTokenIssuer('test-secret-that-is-at-least-32-characters!!');
const app = createApp({
  products: new DrizzleProductRepository(context.db),
  users: new DrizzleUserRepository(context.db),
  passwordHasher: hasher,
  sessionTokens: tokens,
  cookieSecure: false,
});

describe('POST /api/auth/register', () => {
  beforeEach(async () => {
    await context.reset();
  });

  afterAll(async () => {
    await context.close();
  });

  it('creates a CUSTOMER, returns a safe public user, and sets the session cookie', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: '  Ada Lovelace  ', email: 'Ada@Example.com', password: 'password123' })
      .expect(201);

    const user = authUserSchema.parse(response.body);
    expect(user).toEqual({
      id: expect.any(String),
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'CUSTOMER',
    });
    expect(response.body).not.toHaveProperty('passwordHash');
    expect(response.body).not.toHaveProperty('password');

    const setCookie = response.headers['set-cookie'];
    expect(Array.isArray(setCookie)).toBe(true);
    const cookie = (setCookie as unknown as string[])[0] ?? '';
    expect(cookie).toContain('volt_session=');
    expect(cookie.toLowerCase()).toContain('httponly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('Max-Age=3600');
    expect(cookie.toLowerCase()).not.toContain('secure');
  });

  it('persists a normalized email and a scrypt password hash', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'Ada@Example.com', password: 'password123' })
      .expect(201);

    const { users } = await import('../../src/db/schema');
    const rows = await context.db.select().from(users);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.email).toBe('ada@example.com');
    expect(rows[0]?.name).toBe('Ada');
    expect(rows[0]?.role).toBe('CUSTOMER');
    expect(rows[0]?.passwordHash).not.toBe('password123');
    expect(rows[0]?.passwordHash).toMatch(/^scrypt:v1:/);
  });

  it('returns 409 EMAIL_TAKEN for a case-insensitive duplicate email', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'Foo@Example.com', password: 'password123' })
      .expect(201);

    const duplicate = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Another', email: 'foo@example.com', password: 'password123' })
      .expect(409);

    expect(duplicate.body).toMatchObject({ error: { code: 'EMAIL_TAKEN' } });
  });

  it.each([
    [{ email: 'ada@example.com', password: 'password123' }],
    [{ name: 'Ada', email: 'ada@example.com' }],
    [{ name: 'Ada', email: 'ada@example.com', password: 'short' }],
    [{ name: 'Ada', email: 'ada@example.com', password: 'a'.repeat(129) }],
    [{ name: 'Ada', email: 'not-an-email', password: 'password123' }],
  ])('returns 400 VALIDATION_ERROR for invalid input %#', async (body) => {
    const response = await request(app).post('/api/auth/register').send(body).expect(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });
});
