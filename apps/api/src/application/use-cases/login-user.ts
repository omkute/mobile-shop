import type { AuthUser } from '@volt/contracts';
import { InvalidCredentialsError } from '../errors';
import type { PasswordHasher } from '../ports/password-hasher';
import type { SessionTokenIssuer } from '../ports/session-token';
import type { UserRepository } from '../ports/user-repository';

/**
 * A valid scrypt hash that no login can match. Verifying against it when the
 * email is unknown keeps the credential check's timing similar to a wrong
 * password, so the response cannot be used to enumerate accounts.
 *
 * Parameters must stay in sync with ScryptPasswordHasher.
 */
export const DUMMY_PASSWORD_HASH =
  'scrypt:v1:16384:8:1:qx6ff9L40gQV9vhmquy/+Q==:4aHy+lu80LjJsm3c1zKu1OsB0P/4ZemI9Thr12G2JhVo62pJdXsJpqyEG9l8X7TBbTQtJcj/8cuEz0qzjopGXg==';

export interface LoginUserInput {
  email: string;
  password: string;
}

export class LoginUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: SessionTokenIssuer,
    private readonly dummyPasswordHash: string = DUMMY_PASSWORD_HASH,
  ) {}

  async execute(input: LoginUserInput): Promise<{ user: AuthUser; token: string }> {
    const email = input.email.trim().toLowerCase();
    const user = await this.users.findByEmail(email);
    const passwordHash = user?.passwordHash ?? this.dummyPasswordHash;
    const valid = await this.hasher.verify(input.password, passwordHash);

    if (!user || !valid) throw new InvalidCredentialsError();

    const token = await this.tokens.issue({ id: user.id, role: user.role });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    };
  }
}
