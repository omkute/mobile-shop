import { describe, expect, it } from 'vitest';
import type { PasswordHasher } from '../../src/application/ports/password-hasher';
import type { SessionTokenIssuer } from '../../src/application/ports/session-token';
import type { UserRepository } from '../../src/application/ports/user-repository';
import { EmailAlreadyTakenError } from '../../src/application/errors';
import { RegisterUser } from '../../src/application/use-cases/register-user';
import type { User } from '../../src/domain/user';

class FakeUserRepository implements UserRepository {
  readonly users: User[] = [];

  async findById(id: string): Promise<User | null> {
    return this.users.find((user) => user.id === id) ?? null;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.users.find((user) => user.email === email) ?? null;
  }

  async create(input: {
    name: string;
    email: string;
    passwordHash: string;
    role: 'CUSTOMER' | 'ADMIN';
  }): Promise<User> {
    const user: User = {
      id: '11111111-1111-4111-8111-111111111111',
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-01T00:00:00Z'),
    };
    this.users.push(user);
    return user;
  }
}

class FakePasswordHasher implements PasswordHasher {
  readonly calls: string[] = [];

  async hash(password: string): Promise<string> {
    this.calls.push(password);
    return `hashed:${password}`;
  }

  async verify(): Promise<boolean> {
    return true;
  }
}

class FakeSessionTokenIssuer implements SessionTokenIssuer {
  readonly calls: { id: string; role: 'CUSTOMER' | 'ADMIN' }[] = [];

  async issue(user: { id: string; role: 'CUSTOMER' | 'ADMIN' }): Promise<string> {
    this.calls.push(user);
    return 'signed-token';
  }
}

describe('RegisterUser', () => {
  it('normalizes input, hashes the exact password, and returns a safe customer user', async () => {
    const users = new FakeUserRepository();
    const hasher = new FakePasswordHasher();
    const tokens = new FakeSessionTokenIssuer();
    const useCase = new RegisterUser(users, hasher, tokens);

    const result = await useCase.execute({
      name: '  Ada Lovelace  ',
      email: 'Ada@Example.com',
      password: 'password123',
    });

    expect(hasher.calls).toEqual(['password123']);
    expect(tokens.calls).toEqual([
      { id: '11111111-1111-4111-8111-111111111111', role: 'CUSTOMER' },
    ]);
    expect(result.user).toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'CUSTOMER',
    });
    expect(result.token).toBe('signed-token');
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a duplicate email with EmailAlreadyTakenError', async () => {
    const users = new FakeUserRepository();
    await users.create({
      name: 'Existing',
      email: 'ada@example.com',
      passwordHash: 'hashed',
      role: 'CUSTOMER',
    });
    const hasher = new FakePasswordHasher();
    const tokens = new FakeSessionTokenIssuer();
    const useCase = new RegisterUser(users, hasher, tokens);

    await expect(
      useCase.execute({
        name: 'Ada',
        email: 'ADA@EXAMPLE.COM',
        password: 'password123',
      }),
    ).rejects.toBeInstanceOf(EmailAlreadyTakenError);

    expect(hasher.calls).toEqual([]);
    expect(tokens.calls).toEqual([]);
  });
});
