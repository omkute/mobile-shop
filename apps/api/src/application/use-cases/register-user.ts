import type { AuthUser } from '@volt/contracts';
import type { PasswordHasher } from '../ports/password-hasher';
import type { SessionTokenIssuer } from '../ports/session-token';
import type { UserRepository } from '../ports/user-repository';

export interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
}

export class RegisterUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: SessionTokenIssuer,
  ) {}

  async execute(_input: RegisterUserInput): Promise<{ user: AuthUser; token: string }> {
    throw new Error('not implemented');
  }
}