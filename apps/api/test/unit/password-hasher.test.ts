import { describe, expect, it } from 'vitest';
import { ScryptPasswordHasher } from '../../src/infrastructure/security/scrypt-password-hasher';

describe('ScryptPasswordHasher', () => {
  it('produces a versioned scrypt hash with a per-password salt', async () => {
    const hasher = new ScryptPasswordHasher();

    const first = await hasher.hash('password123');
    const second = await hasher.hash('password123');

    expect(first).not.toBe(second);
    expect(first).toMatch(/^scrypt:v1:\d+:\d+:\d+:[A-Za-z0-9+/]+=*:[A-Za-z0-9+/]+=*$/);
  });

  it('verifies the original password and rejects a different one', async () => {
    const hasher = new ScryptPasswordHasher();
    const hash = await hasher.hash('password123');

    await expect(hasher.verify('password123', hash)).resolves.toBe(true);
    await expect(hasher.verify('wrong-password', hash)).resolves.toBe(false);
  });
});
