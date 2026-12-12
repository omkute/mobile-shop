import { Link } from 'react-router';
import type { ProductSummary } from '@volt/contracts';
import { describeSpecs, describeStock, formatMoney, stockTone } from './product-format';

export function ProductCard({ product }: { product: ProductSummary }) {
  const soldOut = product.stock === 0;

  return (
    <Link className="product-card" to={`/products/${product.slug}`}>
      <div className="product-card__media">
        <img
          src={product.imageUrl}
          alt={`${product.brand} ${product.model} in ${product.specs.color}`}
          width={600}
          height={720}
          loading="lazy"
        />
        <span className={`badge badge--${stockTone(product.stock)}`}>
          {describeStock(product.stock)}
        </span>
      </div>
      <div className="product-card__body">
        <p className="product-card__brand">{product.brand}</p>
        <h3 className="product-card__model">{product.model}</h3>
        <p className="product-card__specs">{describeSpecs(product)}</p>
        <div className="product-card__footer">
          <p className="price">{formatMoney(product.price)}</p>
          <p className={`stock stock--${soldOut ? 'sold-out' : 'available'}`}>
            {soldOut ? 'Restocking soon' : 'Ready to ship'}
          </p>
        </div>
      </div>
    </Link>
  );
}
