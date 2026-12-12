export interface SessionTokenPayload {
  id: string;
  role: 'CUSTOMER' | 'ADMIN';
}

export interface SessionTokenIssuer {
  issue(user: SessionTokenPayload): Promise<string>;
}

export interface SessionTokenVerifier {
  verify(token: string): Promise<SessionTokenPayload | null>;
}
