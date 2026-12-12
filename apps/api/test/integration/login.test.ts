import { authUserSchema } from '@volt/contracts';
import { jwtVerify } from 'jose';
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
const hasher = new ScryptPasswordHasher();
const sessions = new JoseSessionTokenIssuer(JWT_SECRET);
const app = createApp({
  products: new DrizzleProductRepository(context.db),
  users: new DrizzleUserRepository(context.db),
  passwordHasher: hasher,
  sessionTokens: sessions,
  sessionVerifier: sessions,
  cookieSecure: false,
});

const secureApp = createApp({
  products: new DrizzleProductRepository(context.db),
  users: new DrizzleUserRepository(context.db),
  passwordHasher: hasher,
  sessionTokens: sessions,
  sessionVerifier: sessions,
  cookieSecure: true,
});

const PASSWORD = 'password123';

async function registerUser(
  application: typeof app = app,
  email = 'ada@example.com',
): Promise<void> {
  await request(application)
    .post('/api/auth/register')
    .send({ name: 'Ada Lovelace', email, password: PASSWORD })
    .expect(201);
}

function sessionCookie(response: request.Response): string {
  const setCookie = response.headers['set-cookie'] as unknown as string[] | undefined;
  return setCookie?.[0] ?? '';
}

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await context.reset();
  });

  afterAll(async () => {
    await context.close();
  });

  it('logs in with normalized credentials and returns a safe public user', async () => {
    await registerUser(app, 'Ada@Example.com');

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: '  ADA@EXAMPLE.COM  ', password: PASSWORD })
      .expect(200);

    expect(authUserSchema.parse(response.body)).toEqual({
      id: expect.any(String),
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'CUSTOMER',
    });
    expect(response.body).not.toHaveProperty('passwordHash');
    expect(response.body).not.toHaveProperty('password');

    const cookie = sessionCookie(response);
    expect(cookie).toContain('volt_session=');
    expect(cookie.toLowerCase()).toContain('httponly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('Max-Age=3600');
    expect(cookie.toLowerCase()).not.toContain('secure');
  });

  it('issues a session JWT with sub, CUSTOMER role, and one-hour expiry', async () => {
    await registerUser(app);

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: PASSWORD })
      .expect(200);

    const cookie = sessionCookie(response);
    const token = cookie.split('volt_session=')[1]?.split(';')[0] ?? '';
    const secret = new TextEncoder().encode(JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);

    expect(payload.sub).toBe(response.body.id);
    expect(payload.role).toBe('CUSTOMER');
    expect((payload.exp as number) - (payload.iat as number)).toBe(3600);
  });

  it('returns the same generic 401 INVALID_CREDENTIALS for a wrong password and an unknown email', async () => {
    await registerUser(app);

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'wrong-password' })
      .expect(401);
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: PASSWORD })
      .expect(401);

    expect(wrongPassword.body).toEqual(unknownEmail.body);
    expect(wrongPassword.body).toEqual({
      error: {
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      },
    });
    expect(wrongPassword.headers['set-cookie']).toBeUndefined();
    expect(unknownEmail.headers['set-cookie']).toBeUndefined();
  });

  it('takes a similar amount of time for a wrong password and an unknown email', async () => {
    await registerUser(app);

    const startWrong = performance.now();
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'wrong-password' })
      .expect(401);
    const wrongPasswordMs = performance.now() - startWrong;

    const startUnknown = performance.now();
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: PASSWORD })
      .expect(401);
    const unknownEmailMs = performance.now() - startUnknown;

    expect(wrongPasswordMs).toBeGreaterThan(15);
    expect(unknownEmailMs).toBeGreaterThan(15);
    expect(Math.abs(wrongPasswordMs - unknownEmailMs)).toBeLessThan(250);
  });

  it.each([
    [{}],
    [{ email: 'ada@example.com' }],
    [{ password: PASSWORD }],
    [{ email: 'not-an-email', password: PASSWORD }],
    [{ email: 'ada@example.com', password: 'a'.repeat(129) }],
    [{ email: 'ada@example.com', password: 42 }],
  ])('returns 400 VALIDATION_ERROR for invalid input %#', async (body) => {
    const response = await request(app).post('/api/auth/login').send(body).expect(400);

    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
    expect(response.headers['set-cookie']).toBeUndefined();
  });

  it('returns Secure when cookieSecure is enabled', async () => {
    await registerUser(secureApp, 'secure@example.com');

    const response = await request(secureApp)
      .post('/api/auth/login')
      .send({ email: 'secure@example.com', password: PASSWORD })
      .expect(200);

    expect(sessionCookie(response).toLowerCase()).toContain('secure');
  });
});
