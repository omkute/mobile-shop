export interface SessionTokenPayload {
  id: string;
  role: 'CUSTOMER' | 'ADMIN';
}

export interface SessionTokenIssuer {
  issue(user: SessionTokenPayload): Promise<string>;
}
