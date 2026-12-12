import { and, asc, count, desc, eq, gte, lte, or, sql } from 'drizzle-orm';
import type {
  ProductFilters,
  ProductPage,
  ProductPageParams,
  ProductRepository,
  ProductSort,
} from '../../application/ports/product-repository';
import type { Database } from '../../db/client';
import { products } from '../../db/schema';
import type { Product } from '../../domain/product';

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function buildConditions(filters: ProductFilters | undefined) {
  const conditions = [eq(products.status, 'ACTIVE')];

  const q = filters?.q?.trim();
  if (q) {
    const pattern = `%${escapeLike(q.toLowerCase())}%`;
    conditions.push(
      or(
        sql`lower(${products.brand}) LIKE ${pattern} ESCAPE '\\'`,
        sql`lower(${products.model}) LIKE ${pattern} ESCAPE '\\'`,
      )!,
    );
  }

  const brand = filters?.brand?.trim();
  if (brand) {
    conditions.push(eq(sql`lower(${products.brand})`, brand.toLowerCase()));
  }

  if (filters?.minPriceCents !== undefined) {
    conditions.push(gte(products.priceCents, filters.minPriceCents));
  }

  if (filters?.maxPriceCents !== undefined) {
    conditions.push(lte(products.priceCents, filters.maxPriceCents));
  }

  return and(...conditions)!;
}

function orderByClause(sort: ProductSort | undefined) {
  switch (sort) {
    case 'price_asc':
      return [asc(products.priceCents), asc(products.id)];
    case 'price_desc':
      return [desc(products.priceCents), desc(products.id)];
    case 'newest':
    default:
      return [sql`${products.createdAt} DESC NULLS LAST`, sql`${products.id} DESC NULLS LAST`];
  }
}

export class DrizzleProductRepository implements ProductRepository {
  constructor(private readonly db: Database) {}

  async findActivePage({ filters, sort, limit, offset }: ProductPageParams): Promise<ProductPage> {
    const where = buildConditions(filters);
    const orderBy = orderByClause(sort);

    const [rows, totalRows] = await Promise.all([
      this.db
        .select()
        .from(products)
        .where(where)
        .orderBy(...orderBy)
        .limit(limit)
        .offset(offset),
      this.db.select({ value: count() }).from(products).where(where),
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

  async findActiveBySlug(slug: string): Promise<Product | null> {
    const [row] = await this.db
      .select()
      .from(products)
      .where(and(eq(products.slug, slug), eq(products.status, 'ACTIVE')))
      .limit(1);

    if (!row) return null;

    return {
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
    };
  }
}
