import { describe, expect, it } from 'vitest';
import type {
  ProductPage,
  ProductPageParams,
  ProductRepository,
} from '../../src/application/ports/product-repository';
import { ListProducts } from '../../src/application/use-cases/list-products';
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
  readonly calls: ProductPageParams[] = [];

  constructor(private readonly result: ProductPage) {}

  async findActivePage(params: ProductPageParams): Promise<ProductPage> {
    this.calls.push(params);
    return this.result;
  }

  async findActiveBySlug(): Promise<Product | null> {
    return null;
  }
}

describe('ListProducts', () => {
  it('asks the repository for the window that matches the requested page', async () => {
    const repository = new StubProductRepository({ items: [makeProduct()], total: 25 });

    const result = await new ListProducts(repository).execute({ page: 3, pageSize: 10 });

    expect(repository.calls).toEqual([{ filters: {}, sort: 'newest', limit: 10, offset: 20 }]);
    expect(result).toMatchObject({ page: 3, pageSize: 10, total: 25, totalPages: 3 });
  });

  it('rounds a partial trailing page up', async () => {
    const repository = new StubProductRepository({ items: [], total: 21 });

    const result = await new ListProducts(repository).execute({ page: 3, pageSize: 10 });

    expect(result.totalPages).toBe(3);
  });

  it('reports zero pages when the catalog has no active products', async () => {
    const repository = new StubProductRepository({ items: [], total: 0 });

    const result = await new ListProducts(repository).execute({ page: 1, pageSize: 12 });

    expect(result.items).toEqual([]);
    expect(result.totalPages).toBe(0);
  });

  it('forwards filters, sort, and converted price bounds to the repository', async () => {
    const repository = new StubProductRepository({ items: [], total: 0 });

    await new ListProducts(repository).execute({
      q: 'pixel',
      brand: 'Google',
      minPrice: 49.99,
      maxPrice: 100,
      sort: 'price_desc',
      page: 2,
      pageSize: 5,
    });

    expect(repository.calls).toEqual([
      {
        filters: {
          q: 'pixel',
          brand: 'Google',
          minPriceCents: 4999,
          maxPriceCents: 10000,
        },
        sort: 'price_desc',
        limit: 5,
        offset: 5,
      },
    ]);
  });
});
