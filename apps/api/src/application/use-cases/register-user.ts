import type { AuthUser } from '@volt/contracts';
import { EmailAlreadyTakenError } from '../errors';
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

  async execute(input: RegisterUserInput): Promise<{ user: AuthUser; token: string }> {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const password = input.password;

    const existing = await this.users.findByEmail(email);
    if (existing) throw new EmailAlreadyTakenError();

    const passwordHash = await this.hasher.hash(password);

    let created;
    try {
      created = await this.users.create({ name, email, passwordHash, role: 'CUSTOMER' });
    } catch (error) {
      if (error instanceof EmailAlreadyTakenError) throw error;
      throw error;
    }

    const token = await this.tokens.issue({ id: created.id, role: created.role });

    return {
      user: {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
      },
      token,
    };
  }
}
