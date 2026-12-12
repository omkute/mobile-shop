import type { Product } from '../../domain/product';
import type { ProductRepository } from '../ports/product-repository';

export interface ListProductsInput {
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

export class ListProducts {
  constructor(private readonly products: ProductRepository) {}

  async execute({ page, pageSize }: ListProductsInput): Promise<ListProductsOutput> {
    const offset = (page - 1) * pageSize;
    const { items, total } = await this.products.findActivePage({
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
