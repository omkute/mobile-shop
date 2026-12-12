import { sql } from 'drizzle-orm';
import { check, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { ProductSpecs, ProductStatus } from '../domain/product';

export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    brand: text('brand').notNull(),
    model: text('model').notNull(),
    description: text('description').notNull(),
    priceCents: integer('price_cents').notNull(),
    currency: text('currency').$type<'INR'>().notNull().default('INR'),
    stock: integer('stock').notNull().default(0),
    imageUrl: text('image_url').notNull(),
    specs: jsonb('specs').$type<ProductSpecs>().notNull(),
    status: text('status').$type<ProductStatus>().notNull().default('ACTIVE'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('products_price_cents_non_negative', sql`${table.priceCents} >= 0`),
    check('products_stock_non_negative', sql`${table.stock} >= 0`),
    check('products_currency_inr', sql`${table.currency} = 'INR'`),
    check('products_status_valid', sql`${table.status} in ('DRAFT', 'ACTIVE', 'ARCHIVED')`),
  ],
);
