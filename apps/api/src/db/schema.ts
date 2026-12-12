import { sql } from 'drizzle-orm';
import { check, index, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { UserRole } from '../domain/user';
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
    index('products_active_created_at_idx')
      .on(table.createdAt.desc(), table.id.desc())
      .where(sql`${table.status} = 'ACTIVE'`),
    index('products_active_price_id_idx')
      .on(table.priceCents, table.id)
      .where(sql`${table.status} = 'ACTIVE'`),
    index('products_active_brand_lower_idx')
      .on(sql`lower(${table.brand})`)
      .where(sql`${table.status} = 'ACTIVE'`),
    index('products_active_brand_trgm_idx')
      .using('gin', sql`lower(${table.brand}) gin_trgm_ops`)
      .where(sql`${table.status} = 'ACTIVE'`),
    index('products_active_model_trgm_idx')
      .using('gin', sql`lower(${table.model}) gin_trgm_ops`)
      .where(sql`${table.status} = 'ACTIVE'`),
  ],
);

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    role: text('role').$type<UserRole>().notNull().default('CUSTOMER'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('users_name_nonempty', sql`length(trim(${table.name})) > 0`),
    check('users_role_valid', sql`${table.role} in ('CUSTOMER', 'ADMIN')`),
    check('users_email_normalized', sql`${table.email} = lower(trim(${table.email}))`),
  ],
);
