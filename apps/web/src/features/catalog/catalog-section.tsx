import { ProductGrid, ProductGridSkeleton } from './product-grid';
import { useProducts } from './use-products';

export function CatalogSection() {
  const { data, isPending, isError, refetch, isFetching } = useProducts();

  return (
    <section id="shop" className="catalog" aria-labelledby="catalog-heading">
      <div className="section-heading">
        <div>
          <p className="eyebrow">The lineup</p>
          <h2 id="catalog-heading">Phones worth your money</h2>
        </div>
        <p className="section-heading__note">
          {data ? `${data.total} phones, each one tested by us` : 'A small, considered selection'}
        </p>
      </div>

      {isPending ? <ProductGridSkeleton /> : null}

      {isError ? (
        <div className="panel panel--error" role="alert">
          <h3>We couldn’t load the catalog</h3>
          <p>Check your connection and give it another go. Your cart is safe.</p>
          <button
            className="button button--primary"
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            {isFetching ? 'Trying again…' : 'Try again'}
          </button>
        </div>
      ) : null}

      {data && data.items.length === 0 ? (
        <div className="panel" role="status">
          <h3>Every phone is sold out</h3>
          <p>We restock every week. Check back soon — no fake countdowns, promise.</p>
        </div>
      ) : null}

      {data && data.items.length > 0 ? <ProductGrid products={data.items} /> : null}
    </section>
  );
}
