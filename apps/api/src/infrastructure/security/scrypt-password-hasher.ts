import type { PasswordHasher } from '../../application/ports/password-hasher';

export class ScryptPasswordHasher implements PasswordHasher {
  async hash(_password: string): Promise<string> {
    throw new Error('not implemented');
  }

  async verify(_password: string, _hash: string): Promise<boolean> {
    throw new Error('not implemented');
  }
}