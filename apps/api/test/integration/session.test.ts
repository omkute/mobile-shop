import { SignJWT } from 'jose';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/http/app';
import { DrizzleProductRepository } from '../../src/infrastructure/repositories/drizzle-product-repository';
import { DrizzleUserRepository } from '../../src/infrastructure/repositories/drizzle-user-repository';
import { JoseSessionTokenIssuer } from '../../src/infrastructure/security/jose-session-token';
import { ScryptPasswordHasher } from '../../src/infrastructure/security/scrypt-password-hasher';
import { createTestContext } from '../helpers/test-context';

const JWT_SECRET = 'test-secret-that-is-at-least-32-characters!!';
const context = createTestContext();
const sessions = new JoseSessionTokenIssuer(JWT_SECRET);
const app = createApp({
  products: new DrizzleProductRepository(context.db),
  users: new DrizzleUserRepository(context.db),
  passwordHasher: new ScryptPasswordHasher(),
  sessionTokens: sessions,
  sessionVerifier: sessions,
  cookieSecure: false,
});

function sessionCookie(response: request.Response): string {
  const setCookie = response.headers['set-cookie'] as unknown as string[] | undefined;
  return setCookie?.[0]?.split(';')[0] ?? '';
}

async function registerAndGetCookie(email = 'ada@example.com'): Promise<string> {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Ada Lovelace', email, password: 'password123' })
    .expect(201);
  return sessionCookie(response);
}

async function expiredToken(userId: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ role: 'CUSTOMER' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt(now - 7200)
    .setExpirationTime(now - 3600)
    .sign(new TextEncoder().encode(JWT_SECRET));
}

describe('session endpoints', () => {
  beforeEach(async () => {
    await context.reset();
  });

  afterAll(async () => {
    await context.close();
  });

  it('returns the current user for a valid session cookie', async () => {
    const cookie = await registerAndGetCookie();

    const response = await request(app).get('/api/auth/me').set('Cookie', cookie).expect(200);

    expect(response.body).toEqual({
      id: expect.any(String),
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'CUSTOMER',
    });
    expect(response.body).not.toHaveProperty('passwordHash');
  });

  it('returns 401 UNAUTHENTICATED without a session cookie', async () => {
    const response = await request(app).get('/api/auth/me').expect(401);

    expect(response.body).toEqual({
      error: { code: 'UNAUTHENTICATED', message: 'Authentication required' },
    });
  });

  it('returns 401 UNAUTHENTICATED for a malformed token', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', 'volt_session=not-a-jwt')
      .expect(401);

    expect(response.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
  });

  it('returns 401 UNAUTHENTICATED for an expired token', async () => {
    const registered = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'ada@example.com', password: 'password123' })
      .expect(201);
    const token = await expiredToken(registered.body.id);

    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `volt_session=${token}`)
      .expect(401);

    expect(response.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
  });

  it('returns 401 when the user no longer exists', async () => {
    const cookie = await registerAndGetCookie();
    const { users } = await import('../../src/db/schema');
    await context.db.delete(users);

    await request(app).get('/api/auth/me').set('Cookie', cookie).expect(401);
  });

  it('clears the session cookie on logout', async () => {
    const cookie = await registerAndGetCookie();

    const response = await request(app).post('/api/auth/logout').set('Cookie', cookie).expect(204);

    const cleared = response.headers['set-cookie'] as unknown as string[] | undefined;
    const cookieHeader = cleared?.[0] ?? '';
    expect(cookieHeader).toContain('volt_session=;');
    expect(cookieHeader).toContain('Path=/');
    expect(cookieHeader.toLowerCase()).toContain('httponly');
    expect(cookieHeader).toContain('SameSite=Lax');
    expect(cookieHeader).toContain('Expires=Thu, 01 Jan 1970');
  });

  it('allows logout without an existing session', async () => {
    const response = await request(app).post('/api/auth/logout').expect(204);
    expect(response.headers['set-cookie']).toBeDefined();
  });

  it('rejects state-changing requests from an untrusted origin', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Origin', 'https://evil.example')
      .send({ email: 'ada@example.com', password: 'password123' })
      .expect(403);

    expect(response.body).toMatchObject({ error: { code: 'FORBIDDEN' } });
  });

  it('allows state-changing requests from the configured web origin', async () => {
    await request(app)
      .post('/api/auth/register')
      .set('Origin', 'http://localhost:3002')
      .send({ name: 'Ada', email: 'ada@example.com', password: 'password123' })
      .expect(201);
  });

  it('does not block safe requests because of their origin', async () => {
    await request(app).get('/api/auth/me').set('Origin', 'https://evil.example').expect(401);
  });
});
