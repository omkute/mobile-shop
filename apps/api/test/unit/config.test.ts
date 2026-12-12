import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config';

describe('loadConfig', () => {
  it('rejects a missing JWT_SECRET in production', () => {
    expect(() => loadConfig({ NODE_ENV: 'production', DATABASE_URL: 'postgresql://x' })).toThrow();
  });

  it('rejects the development-only JWT_SECRET in production', () => {
    expect(() =>
      loadConfig({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://x',
        JWT_SECRET: 'dev-only-insecure-jwt-secret-change-me-please-32chars-minimum',
      }),
    ).toThrow();
  });

  it('accepts an explicit JWT_SECRET in production', () => {
    const config = loadConfig({
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://x',
      JWT_SECRET: 'a-production-secret-that-is-long-enough-12345',
    });
    expect(config.jwtSecret).toBe('a-production-secret-that-is-long-enough-12345');
  });
});
