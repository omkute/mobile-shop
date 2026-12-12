import { SignJWT, jwtVerify } from 'jose';
import type {
  SessionTokenIssuer,
  SessionTokenPayload,
  SessionTokenVerifier,
} from '../../application/ports/session-token';

function isRole(value: unknown): value is 'CUSTOMER' | 'ADMIN' {
  return value === 'CUSTOMER' || value === 'ADMIN';
}

export class JoseSessionTokenIssuer implements SessionTokenIssuer, SessionTokenVerifier {
  constructor(private readonly secret: string) {}

  async issue(user: SessionTokenPayload): Promise<string> {
    const key = new TextEncoder().encode(this.secret);
    return new SignJWT({ role: user.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(key);
  }

  async verify(token: string): Promise<SessionTokenPayload | null> {
    try {
      const key = new TextEncoder().encode(this.secret);
      const { payload } = await jwtVerify(token, key);
      if (typeof payload.sub !== 'string' || !isRole(payload.role)) return null;
      return { id: payload.sub, role: payload.role };
    } catch {
      return null;
    }
  }
}
