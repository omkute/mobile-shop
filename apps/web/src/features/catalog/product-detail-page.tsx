import { useLocation, useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ApiError, fetchProductDetail } from '../../lib/api';
import { describeStock, formatMoney, stockTone } from './product-format';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const query = useQuery({
    queryKey: ['products', 'detail', slug],
    queryFn: ({ signal }) => fetchProductDetail(slug ?? '', signal),
    enabled: Boolean(slug),
  });

  const product = query.data;
  const isNotFound = query.isError && query.error instanceof ApiError && query.error.status === 404;

  function goBack() {
    if (location.key !== 'default') {
      navigate(-1);
    } else {
      navigate('/');
    }
  }

  if (query.isPending) {
    return (
      <section className="product-detail" aria-busy="true" aria-live="polite">
        <p className="visually-hidden">Loading phone…</p>
        <div className="skeleton-card" aria-hidden="true" />
      </section>
    );
  }

  if (query.isError) {
    return (
      <section className="product-detail panel panel--error" role="alert">
        <h2>{isNotFound ? 'Phone not found' : 'We couldn’t load this phone'}</h2>
        <p>
          {isNotFound
            ? 'This phone is not available in the catalog.'
            : 'Check your connection and give it another go.'}
        </p>
        <div className="product-detail__actions">
          <button className="button button--primary" type="button" onClick={goBack}>
            Back to catalog
          </button>
          {!isNotFound ? (
            <button
              className="button"
              type="button"
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
            >
              {query.isFetching ? 'Trying again…' : 'Try again'}
            </button>
          ) : null}
        </div>
      </section>
    );
  }

  if (!product) {
    return null;
  }

  const soldOut = product.stock === 0;

  return (
    <section className="product-detail">
      <div className="product-detail__header">
        <button className="text-link" type="button" onClick={goBack}>
          ← Back to catalog
        </button>
      </div>
      <div className="product-detail__layout">
        <div className="product-detail__media">
          <img
            src={product.imageUrl}
            alt={`${product.brand} ${product.model} in ${product.specs.color}`}
            width={600}
            height={720}
          />
          <span className={`badge badge--${stockTone(product.stock)}`}>
            {describeStock(product.stock)}
          </span>
        </div>
        <div className="product-detail__body">
          <p className="product-card__brand">{product.brand}</p>
          <h1>{product.model}</h1>
          <p className="product-detail__description">{product.description}</p>
          <p className="price">{formatMoney(product.price)}</p>
          <p className={`stock stock--${soldOut ? 'sold-out' : 'available'}`}>
            {soldOut ? 'Restocking soon' : 'Ready to ship'}
          </p>
          <h2>Specifications</h2>
          <dl className="specs">
            <div>
              <dt>Storage</dt>
              <dd>{product.specs.storageGb} GB</dd>
            </div>
            <div>
              <dt>RAM</dt>
              <dd>{product.specs.ramGb} GB</dd>
            </div>
            <div>
              <dt>Display</dt>
              <dd>{product.specs.displayInches}″</dd>
            </div>
            <div>
              <dt>Color</dt>
              <dd>{product.specs.color}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
