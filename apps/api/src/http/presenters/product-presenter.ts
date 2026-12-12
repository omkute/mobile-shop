import type { ProductSummary } from '@volt/contracts';
import type { Product } from '../../domain/product';

export function toProductSummary(product: Product): ProductSummary {
  return {
    id: product.id,
    slug: product.slug,
    brand: product.brand,
    model: product.model,
    description: product.description,
    price: {
      amountCents: product.priceCents,
      currency: product.currency,
    },
    stock: product.stock,
    imageUrl: product.imageUrl,
    specs: product.specs,
  };
}
