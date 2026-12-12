import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { PasswordHasher } from '../../src/application/ports/password-hasher';
import type { ProductRepository } from '../../src/application/ports/product-repository';
import type { SessionTokenIssuer } from '../../src/application/ports/session-token';
import type { UserRepository } from '../../src/application/ports/user-repository';
import { createApp } from '../../src/http/app';

const noProducts: ProductRepository = {
  async findActivePage() {
    return { items: [], total: 0 };
  },
  async findActiveBySlug() {
    return null;
  },
};

const noUsers: UserRepository = {
  async findById() {
    return null;
  },
  async findByEmail() {
    return null;
  },
  async create() {
    throw new Error('not implemented');
  },
};

const noPasswordHasher: PasswordHasher = {
  async hash() {
    return '';
  },
  async verify() {
    return false;
  },
};

const noSessionTokens: SessionTokenIssuer = {
  async issue() {
    return '';
  },
};

const app = createApp({
  products: noProducts,
  users: noUsers,
  passwordHasher: noPasswordHasher,
  sessionTokens: noSessionTokens,
  sessionVerifier: {
    async verify() {
      return null;
    },
  },
});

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
