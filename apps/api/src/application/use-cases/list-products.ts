import type { Product } from '../../domain/product';
import type { ProductFilters, ProductRepository, ProductSort } from '../ports/product-repository';

export interface ListProductsInput {
  q?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSort;
  page: number;
  pageSize: number;
}

export interface ListProductsOutput {
  items: Product[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

function rupeesToPaise(value: number): number {
  const text = value.toFixed(2);
  const [whole, cents = '00'] = text.split('.');
  return Number(whole) * 100 + Number(cents);
}

export class ListProducts {
  constructor(private readonly products: ProductRepository) {}

  async execute({
    q,
    brand,
    minPrice,
    maxPrice,
    sort = 'newest',
    page,
    pageSize,
  }: ListProductsInput): Promise<ListProductsOutput> {
    const filters: ProductFilters = {};
    if (q !== undefined) filters.q = q;
    if (brand !== undefined) filters.brand = brand;
    if (minPrice !== undefined) filters.minPriceCents = rupeesToPaise(minPrice);
    if (maxPrice !== undefined) filters.maxPriceCents = rupeesToPaise(maxPrice);

    const offset = (page - 1) * pageSize;
    const { items, total } = await this.products.findActivePage({
      filters,
      sort,
      limit: pageSize,
      offset,
    });

    return {
      items,
      page,
      pageSize,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
    };
  }
}
