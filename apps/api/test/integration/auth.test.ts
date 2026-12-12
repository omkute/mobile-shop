import { authUserSchema } from '@volt/contracts';
import { jwtVerify } from 'jose';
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
  sessionVerifier: tokens,
  cookieSecure: false,
});

const secureTokens = new JoseSessionTokenIssuer('test-secret-that-is-at-least-32-characters!!');
const secureApp = createApp({
  products: new DrizzleProductRepository(context.db),
  users: new DrizzleUserRepository(context.db),
  passwordHasher: hasher,
  sessionTokens: secureTokens,
  sessionVerifier: secureTokens,
  cookieSecure: true,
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
    [{ name: '   ', email: 'ada@example.com', password: 'password123' }],
    [{ name: 'a'.repeat(101), email: 'ada@example.com', password: 'password123' }],
    [{ name: 'Ada', email: `${'a'.repeat(255)}@example.com`, password: 'password123' }],
  ])('returns 400 VALIDATION_ERROR for invalid input %#', async (body) => {
    const response = await request(app).post('/api/auth/register').send(body).expect(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('strips mass-assigned role fields and creates a CUSTOMER', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'ada@example.com', password: 'password123', role: 'ADMIN' })
      .expect(201);

    expect(response.body.role).toBe('CUSTOMER');

    const { users } = await import('../../src/db/schema');
    const rows = await context.db.select().from(users);
    expect(rows[0]?.role).toBe('CUSTOMER');
  });

  it('stores trimmed and normalized values', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: '  Ada  ', email: '  Ada@Example.com  ', password: 'password123' })
      .expect(201);

    const { users } = await import('../../src/db/schema');
    const rows = await context.db.select().from(users);
    expect(rows[0]?.name).toBe('Ada');
    expect(rows[0]?.email).toBe('ada@example.com');
  });

  it('issues a JWT cookie with sub, CUSTOMER role, and one-hour expiry', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'ada@example.com', password: 'password123' })
      .expect(201);

    const setCookie = response.headers['set-cookie'] as unknown as string[];
    const cookie = setCookie[0] ?? '';
    const token = cookie.split('volt_session=')[1]?.split(';')[0] ?? '';
    const secret = new TextEncoder().encode('test-secret-that-is-at-least-32-characters!!');
    const { payload } = await jwtVerify(token, secret);

    expect(payload.sub).toBe(response.body.id);
    expect(payload.role).toBe('CUSTOMER');
    expect((payload.exp as number) - (payload.iat as number)).toBe(3600);
  });

  it('returns Secure when cookieSecure is enabled', async () => {
    const response = await request(secureApp)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'secure@example.com', password: 'password123' })
      .expect(201);

    const setCookie = response.headers['set-cookie'] as unknown as string[];
    const cookie = setCookie[0] ?? '';
    expect(cookie.toLowerCase()).toContain('secure');
  });

  it('allows only one registration under concurrent duplicate requests', async () => {
    const body = { name: 'Ada', email: 'race@example.com', password: 'password123' };
    const [first, second] = await Promise.all([
      request(app).post('/api/auth/register').send(body),
      request(app).post('/api/auth/register').send(body),
    ]);

    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([201, 409]);
    const conflict = first.status === 409 ? first : second;
    expect(conflict.body).toMatchObject({ error: { code: 'EMAIL_TAKEN' } });

    const { users } = await import('../../src/db/schema');
    const rows = await context.db.select().from(users);
    expect(rows.filter((row) => row.email === 'race@example.com')).toHaveLength(1);
  });
});
