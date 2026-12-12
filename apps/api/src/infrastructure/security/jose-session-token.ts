import { SignJWT } from 'jose';
import type { SessionTokenIssuer } from '../../application/ports/session-token';

export class JoseSessionTokenIssuer implements SessionTokenIssuer {
  constructor(private readonly secret: string) {}

  async issue(user: { id: string; role: 'CUSTOMER' | 'ADMIN' }): Promise<string> {
    const key = new TextEncoder().encode(this.secret);
    return new SignJWT({ role: user.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(key);
  }
}
