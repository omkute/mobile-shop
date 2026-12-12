import type { Product } from '../../domain/product';

export interface ProductPage {
  items: Product[];
  total: number;
}

export interface ProductPageParams {
  limit: number;
  offset: number;
}

export interface ProductRepository {
  findActivePage(params: ProductPageParams): Promise<ProductPage>;
}
