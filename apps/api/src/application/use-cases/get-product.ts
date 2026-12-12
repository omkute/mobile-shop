import type { Product } from '../../domain/product';
import type { ProductRepository } from '../ports/product-repository';

export interface GetProductInput {
  slug: string;
}

export class GetProduct {
  constructor(private readonly products: ProductRepository) {}

  async execute({ slug }: GetProductInput): Promise<Product | null> {
    return this.products.findActiveBySlug(slug);
  }
}
