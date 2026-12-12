import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/http/app';
import { DrizzleProductRepository } from '../../src/infrastructure/repositories/drizzle-product-repository';
import { DrizzleUserRepository } from '../../src/infrastructure/repositories/drizzle-user-repository';
import { JoseSessionTokenIssuer } from '../../src/infrastructure/security/jose-session-token';
import { ScryptPasswordHasher } from '../../src/infrastructure/security/scrypt-password-hasher';
import { createTestContext } from '../helpers/test-context';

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

describe('auth rate limiting', () => {
  afterAll(async () => {
    await context.close();
  });

  it('returns 429 RATE_LIMITED after repeated failed logins', async () => {
    const attempt = () =>
      request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'password123' });

    for (let index = 0; index < 30; index += 1) {
      await attempt().expect(401);
    }

    const blocked = await attempt().expect(429);
    expect(blocked.body).toMatchObject({ error: { code: 'RATE_LIMITED' } });
    expect(blocked.headers['retry-after']).toMatch(/^\d+$/);
  }, 15_000);
});
