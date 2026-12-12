import type { SessionTokenIssuer } from '../../application/ports/session-token';

export class JoseSessionTokenIssuer implements SessionTokenIssuer {
  constructor(private readonly secret: string) {}

  async issue(_user: { id: string; role: 'CUSTOMER' | 'ADMIN' }): Promise<string> {
    throw new Error('not implemented');
  }
}