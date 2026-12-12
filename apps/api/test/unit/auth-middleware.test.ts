import cookieParser from 'cookie-parser';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type {
  SessionTokenPayload,
  SessionTokenVerifier,
} from '../../src/application/ports/session-token';
import { createRequireAuth, requireRole } from '../../src/http/auth-middleware';
import { errorHandler } from '../../src/http/errors';

const tokens: Record<string, SessionTokenPayload> = {
  customer: { id: '11111111-1111-4111-8111-111111111111', role: 'CUSTOMER' },
  admin: { id: '22222222-2222-4222-8222-222222222222', role: 'ADMIN' },
};

const verifier: SessionTokenVerifier = {
  async verify(token: string) {
    return tokens[token] ?? null;
  },
};

const app = express();
app.use(cookieParser());
app.get('/protected', createRequireAuth(verifier), (req, res) => {
  res.status(200).json({ user: req.user });
});
app.get('/admin', createRequireAuth(verifier), requireRole('ADMIN'), (_req, res) => {
  res.status(200).json({ status: 'ok' });
});
app.use(errorHandler);

describe('authorization middleware', () => {
  it('rejects a protected request without a valid session', async () => {
    const response = await request(app).get('/protected').expect(401);
    expect(response.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
  });

  it('attaches the verified user to the request', async () => {
    const response = await request(app)
      .get('/protected')
      .set('Cookie', 'volt_session=customer')
      .expect(200);

    expect(response.body).toEqual({ user: tokens.customer });
  });

  it('returns 403 FORBIDDEN when a customer requests an admin route', async () => {
    const response = await request(app)
      .get('/admin')
      .set('Cookie', 'volt_session=customer')
      .expect(403);

    expect(response.body).toMatchObject({ error: { code: 'FORBIDDEN' } });
  });

  it('allows an admin through the admin guard', async () => {
    await request(app).get('/admin').set('Cookie', 'volt_session=admin').expect(200);
  });
});
