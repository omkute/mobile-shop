import type { ProductSummary } from '@volt/contracts';
import { ProductCard } from './product-card';

export function ProductGrid({ products }: { products: ProductSummary[] }) {
  return (
    <ul className="product-grid" aria-label="Smartphones">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton() {
  return (
    <div className="product-grid-skeleton" role="status" aria-live="polite">
      <span className="visually-hidden">Loading phones…</span>
      {[0, 1, 2, 3].map((index) => (
        <div className="skeleton-card" key={index} aria-hidden="true">
          <div className="skeleton-card__media" />
          <div className="skeleton-card__body">
            <div className="skeleton-line skeleton-line--short" />
            <div className="skeleton-line skeleton-line--title" />
            <div className="skeleton-line" />
          </div>
        </div>
      ))}
    </div>
  );
}
