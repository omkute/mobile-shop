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

  it('rejects malformed and unsupported hashes', async () => {
    const hasher = new ScryptPasswordHasher();

    await expect(hasher.verify('password123', 'not-a-hash')).resolves.toBe(false);
    await expect(hasher.verify('password123', 'scrypt:v1:1:8:1:AAAA:BBBB')).resolves.toBe(false);
    await expect(
      hasher.verify(
        'password123',
        'scrypt:v1:999999:8:1:AAAAAAAAAAAAAAAA:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
      ),
    ).resolves.toBe(false);
  });
});
