import { describe, expect, it } from 'vitest';
import type {
  ProductPage,
  ProductPageParams,
  ProductRepository,
} from '../../src/application/ports/product-repository';
import { GetProduct } from '../../src/application/use-cases/get-product';
import type { Product } from '../../src/domain/product';

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    slug: 'test-phone',
    brand: 'Test',
    model: 'Phone',
    description: 'A phone used in tests',
    priceCents: 10_00,
    currency: 'INR',
    stock: 3,
    imageUrl: '/images/test.svg',
    specs: { storageGb: 128, ramGb: 8, displayInches: 6.1, color: 'Black' },
    status: 'ACTIVE',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

class StubProductRepository implements ProductRepository {
  constructor(private readonly result: Product | null) {}

  async findActivePage(_params: ProductPageParams): Promise<ProductPage> {
    return { items: [], total: 0 };
  }

  async findActiveBySlug(slug: string): Promise<Product | null> {
    return slug === this.result?.slug ? this.result : null;
  }
}

describe('GetProduct', () => {
  it('returns the active product for a known slug', async () => {
    const product = makeProduct({ slug: 'known-phone' });
    const repository = new StubProductRepository(product);

    await expect(new GetProduct(repository).execute({ slug: 'known-phone' })).resolves.toEqual(
      product,
    );
  });

  it('returns null for a missing or non-active slug', async () => {
    const repository = new StubProductRepository(makeProduct({ slug: 'active-phone' }));

    await expect(new GetProduct(repository).execute({ slug: 'missing-phone' })).resolves.toBeNull();
  });
});
