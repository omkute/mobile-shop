import type { AuthUser, RegisterInput } from '@volt/contracts';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function register(_input: RegisterInput): Promise<AuthUser> {
  throw new Error('not implemented');
}