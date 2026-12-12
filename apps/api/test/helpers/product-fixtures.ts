import type { Database } from '../../src/db/client';
import { products } from '../../src/db/schema';

type ProductInsert = typeof products.$inferInsert;

export function productValues(overrides: Partial<ProductInsert> = {}): ProductInsert {
  return {
    slug: `phone-${crypto.randomUUID()}`,
    brand: 'Apple',
    model: 'iPhone 15',
    description: 'A phone used in tests',
    priceCents: 7_990_000,
    stock: 5,
    imageUrl: '/images/iphone-15.svg',
    specs: { storageGb: 128, ramGb: 6, displayInches: 6.1, color: 'Blue' },
    status: 'ACTIVE',
    ...overrides,
  };
}

export async function insertProduct(
  db: Database,
  overrides: Partial<ProductInsert> = {},
): Promise<typeof products.$inferSelect> {
  const [row] = await db.insert(products).values(productValues(overrides)).returning();

  if (!row) {
    throw new Error('Failed to insert product fixture');
  }

  return row;
}
