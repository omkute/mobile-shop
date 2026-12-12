import type { CreateUserInput, UserRepository } from '../../application/ports/user-repository';
import type { Database } from '../../db/client';
import type { User } from '../../domain/user';

export class DrizzleUserRepository implements UserRepository {
  constructor(private readonly db: Database) {}

  async findByEmail(_email: string): Promise<User | null> {
    throw new Error('not implemented');
  }

  async create(_input: CreateUserInput): Promise<User> {
    throw new Error('not implemented');
  }
}