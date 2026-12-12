import { count, desc, eq } from 'drizzle-orm';
import type {
  ProductPage,
  ProductPageParams,
  ProductRepository,
} from '../../application/ports/product-repository';
import type { Database } from '../../db/client';
import { products } from '../../db/schema';
import type { Product } from '../../domain/product';

export class DrizzleProductRepository implements ProductRepository {
  constructor(private readonly db: Database) {}

  async findActivePage({ limit, offset }: ProductPageParams): Promise<ProductPage> {
    const activeProducts = eq(products.status, 'ACTIVE');

    const [rows, totalRows] = await Promise.all([
      this.db
        .select()
        .from(products)
        .where(activeProducts)
        .orderBy(desc(products.createdAt), desc(products.id))
        .limit(limit)
        .offset(offset),
      this.db.select({ value: count() }).from(products).where(activeProducts),
    ]);

    return {
      items: rows.map((row): Product => ({
        id: row.id,
        slug: row.slug,
        brand: row.brand,
        model: row.model,
        description: row.description,
        priceCents: row.priceCents,
        currency: row.currency,
        stock: row.stock,
        imageUrl: row.imageUrl,
        specs: row.specs,
        status: row.status,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
      total: totalRows[0]?.value ?? 0,
    };
  }
}
