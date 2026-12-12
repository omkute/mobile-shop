import { loadConfig } from '../config';
import { createDb } from './client';
import { products } from './schema';

type ProductInsert = typeof products.$inferInsert;

const seedProducts: ProductInsert[] = [
  {
    slug: 'iphone-15',
    brand: 'Apple',
    model: 'iPhone 15',
    description:
      'The familiar iPhone formula, refined: USB-C, Dynamic Island, and a 48MP main camera in a colourful aluminium frame.',
    priceCents: 7_990_000,
    stock: 12,
    imageUrl: '/images/iphone-15.svg',
    specs: { storageGb: 128, ramGb: 6, displayInches: 6.1, color: 'Blue' },
    status: 'ACTIVE',
    createdAt: new Date('2026-12-08T09:00:00Z'),
    updatedAt: new Date('2026-12-08T09:00:00Z'),
  },
  {
    slug: 'galaxy-s24',
    brand: 'Samsung',
    model: 'Galaxy S24',
    description:
      'A compact flagship with a 120Hz AMOLED display, seven years of updates, and Galaxy AI tools built in.',
    priceCents: 7_499_900,
    stock: 8,
    imageUrl: '/images/galaxy-s24.svg',
    specs: { storageGb: 256, ramGb: 8, displayInches: 6.2, color: 'Onyx Black' },
    status: 'ACTIVE',
    createdAt: new Date('2026-12-07T09:00:00Z'),
    updatedAt: new Date('2026-12-07T09:00:00Z'),
  },
  {
    slug: 'pixel-8a',
    brand: 'Google',
    model: 'Pixel 8a',
    description:
      "The best camera value in the lineup, with Google's clean software and seven years of promised updates.",
    priceCents: 4_999_900,
    stock: 0,
    imageUrl: '/images/pixel-8a.svg',
    specs: { storageGb: 128, ramGb: 8, displayInches: 6.1, color: 'Bay' },
    status: 'ACTIVE',
    createdAt: new Date('2026-12-06T09:00:00Z'),
    updatedAt: new Date('2026-12-06T09:00:00Z'),
  },
  {
    slug: 'oneplus-12r',
    brand: 'OnePlus',
    model: 'OnePlus 12R',
    description:
      'Flagship-class speed and battery life without the flagship price. A dependable everyday performer.',
    priceCents: 3_999_900,
    stock: 21,
    imageUrl: '/images/oneplus-12r.svg',
    specs: { storageGb: 256, ramGb: 16, displayInches: 6.78, color: 'Iron Gray' },
    status: 'ACTIVE',
    createdAt: new Date('2026-12-05T09:00:00Z'),
    updatedAt: new Date('2026-12-05T09:00:00Z'),
  },
  {
    slug: 'iphone-14-archived',
    brand: 'Apple',
    model: 'iPhone 14',
    description: 'Previous-generation iPhone, retired from the catalog but kept for order history.',
    priceCents: 5_990_000,
    stock: 0,
    imageUrl: '/images/iphone-15.svg',
    specs: { storageGb: 128, ramGb: 6, displayInches: 6.1, color: 'Midnight' },
    status: 'ARCHIVED',
    createdAt: new Date('2024-09-01T09:00:00Z'),
    updatedAt: new Date('2026-11-01T09:00:00Z'),
  },
];

async function seed(): Promise<void> {
  const config = loadConfig();
  const { db, pool } = createDb(config.databaseUrl);

  try {
    for (const product of seedProducts) {
      await db
        .insert(products)
        .values(product)
        .onConflictDoUpdate({
          target: products.slug,
          set: {
            brand: product.brand,
            model: product.model,
            description: product.description,
            priceCents: product.priceCents,
            stock: product.stock,
            imageUrl: product.imageUrl,
            specs: product.specs,
            status: product.status,
            updatedAt: new Date(),
          },
        });
    }

    console.log(`[seed] upserted ${seedProducts.length} products`);
  } finally {
    await pool.end();
  }
}

await seed();
