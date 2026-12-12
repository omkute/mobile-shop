import type { Product } from '../../domain/product';

export type ProductSort = 'newest' | 'price_asc' | 'price_desc';

export interface ProductFilters {
  q?: string;
  brand?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
}

export interface ProductPage {
  items: Product[];
  total: number;
}

export interface ProductPageParams {
  filters?: ProductFilters;
  sort?: ProductSort;
  limit: number;
  offset: number;
}

export interface ProductRepository {
  findActivePage(params: ProductPageParams): Promise<ProductPage>;
  findActiveBySlug(slug: string): Promise<Product | null>;
}
