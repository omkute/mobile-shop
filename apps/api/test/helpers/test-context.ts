import { sql } from 'drizzle-orm';
import { createDb, type Database } from '../../src/db/client';

export interface TestContext {
  db: Database;
  reset: () => Promise<void>;
  close: () => Promise<void>;
}

/**
 * Each test file owns one pool and truncates between tests. Integration files
 * run sequentially (see vitest.config.ts) so they cannot interfere.
 */
export function createTestContext(): TestContext {
  const { db, pool } = createDb(
    process.env.DATABASE_URL ?? 'postgresql://volt:volt@localhost:5433/volt_test',
  );

  return {
    db,
    async reset() {
      await db.execute(
        sql`TRUNCATE TABLE cart_items, carts, users, products RESTART IDENTITY CASCADE`,
      );
    },
    async close() {
      await pool.end();
    },
  };
}
