import { eq } from 'drizzle-orm';
import type { CreateUserInput, UserRepository } from '../../application/ports/user-repository';
import { EmailAlreadyTakenError } from '../../application/errors';
import type { Database } from '../../db/client';
import { users } from '../../db/schema';
import type { User } from '../../domain/user';

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current; depth += 1) {
    if (typeof current === 'object' && current !== null) {
      const code = (current as { code?: unknown }).code;
      if (code === '23505') return true;
      current = (current as { cause?: unknown }).cause ?? (current as { error?: unknown }).error;
    } else {
      break;
    }
  }
  return false;
}

export class DrizzleUserRepository implements UserRepository {
  constructor(private readonly db: Database) {}

  async findById(id: string): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    if (!row) return null;
    return this.toUser(row);
  }

  async findByEmail(email: string): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!row) return null;
    return this.toUser(row);
  }

  async create(input: CreateUserInput): Promise<User> {
    try {
      const [row] = await this.db
        .insert(users)
        .values({
          name: input.name,
          email: input.email,
          passwordHash: input.passwordHash,
          role: input.role,
        })
        .returning();
      if (!row) throw new Error('Failed to insert user');
      return this.toUser(row);
    } catch (error) {
      if (isUniqueViolation(error)) throw new EmailAlreadyTakenError();
      throw error;
    }
  }

  private toUser(row: typeof users.$inferSelect): User {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.passwordHash,
      role: row.role,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
