import { Link, useSearchParams } from 'react-router';
import { ProductGrid, ProductGridSkeleton } from './product-grid';
import { useProducts } from './use-products';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];

function readParams(searchParams: URLSearchParams) {
  return {
    q: searchParams.get('q') ?? '',
    brand: searchParams.get('brand') ?? '',
    minPrice: searchParams.get('minPrice') ?? '',
    maxPrice: searchParams.get('maxPrice') ?? '',
    sort: searchParams.get('sort') ?? 'newest',
    page: Number(searchParams.get('page') ?? '1') || 1,
  };
}

function buildPageUrl(searchParams: URLSearchParams, page: number): string {
  const next = new URLSearchParams(searchParams);
  if (page <= 1) {
    next.delete('page');
  } else {
    next.set('page', String(page));
  }
  const query = next.toString();
  return query ? `/?${query}` : '/';
}

export function CatalogSection() {
  const [searchParams, setSearchParams] = useSearchParams();
  const params = readParams(searchParams);

  const requestParams = {
    q: searchParams.get('q') ?? undefined,
    brand: searchParams.get('brand') ?? undefined,
    minPrice: searchParams.get('minPrice') ?? undefined,
    maxPrice: searchParams.get('maxPrice') ?? undefined,
    sort: searchParams.get('sort') ?? 'newest',
    page: params.page,
    pageSize: 12,
  };

  const { data, isPending, isError, refetch, isFetching } = useProducts(requestParams);

  const hasFilters =
    Boolean(
      requestParams.q || requestParams.brand || requestParams.minPrice || requestParams.maxPrice,
    ) || requestParams.sort !== 'newest';

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    const q = String(data.get('q') ?? '').trim();
    const brand = String(data.get('brand') ?? '').trim();
    const minPrice = String(data.get('minPrice') ?? '').trim();
    const maxPrice = String(data.get('maxPrice') ?? '').trim();
    const sort = String(data.get('sort') ?? 'newest');
    if (q) next.set('q', q);
    if (brand) next.set('brand', brand);
    if (minPrice) next.set('minPrice', minPrice);
    if (maxPrice) next.set('maxPrice', maxPrice);
    if (sort && sort !== 'newest') next.set('sort', sort);
    setSearchParams(next);
  }

  function clearFilters() {
    setSearchParams(new URLSearchParams());
  }

  const page = params.page;
  const totalPages = data?.totalPages ?? 0;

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

      <form
        key={searchParams.toString()}
        className="catalog-filters"
        onSubmit={applyFilters}
        aria-labelledby="catalog-heading"
      >
        <div className="catalog-filters__row">
          <label className="field">
            <span>Search</span>
            <input type="search" name="q" defaultValue={params.q} aria-label="Search phones" />
          </label>
          <label className="field">
            <span>Brand</span>
            <input
              type="text"
              name="brand"
              defaultValue={params.brand}
              aria-label="Filter by brand"
            />
          </label>
          <label className="field">
            <span>Min price (₹)</span>
            <input
              type="number"
              name="minPrice"
              inputMode="decimal"
              min="0"
              step="0.01"
              defaultValue={params.minPrice}
              aria-label="Minimum price in rupees"
            />
          </label>
          <label className="field">
            <span>Max price (₹)</span>
            <input
              type="number"
              name="maxPrice"
              inputMode="decimal"
              min="0"
              step="0.01"
              defaultValue={params.maxPrice}
              aria-label="Maximum price in rupees"
            />
          </label>
          <label className="field">
            <span>Sort</span>
            <select name="sort" defaultValue={params.sort} aria-label="Sort phones">
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="catalog-filters__actions">
          <button className="button button--primary" type="submit">
            Apply filters
          </button>
          <button className="button" type="button" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      </form>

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
          {hasFilters ? (
            <>
              <h3>No phones match these filters</h3>
              <p>Try widening your search or clearing the filters.</p>
              <button className="button button--primary" type="button" onClick={clearFilters}>
                Clear filters
              </button>
            </>
          ) : (
            <>
              <h3>Every phone is sold out</h3>
              <p>We restock every week. Check back soon — no fake countdowns, promise.</p>
            </>
          )}
        </div>
      ) : null}

      {data && data.items.length > 0 ? <ProductGrid products={data.items} /> : null}

      {data && totalPages > 1 ? (
        <nav className="pagination" aria-label="Pagination">
          {page > 1 ? (
            <Link className="button" to={buildPageUrl(searchParams, page - 1)}>
              Previous
            </Link>
          ) : (
            <button className="button" type="button" disabled>
              Previous
            </button>
          )}
          <span aria-live="polite">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link className="button" to={buildPageUrl(searchParams, page + 1)}>
              Next
            </Link>
          ) : (
            <button className="button" type="button" disabled>
              Next
            </button>
          )}
        </nav>
      ) : null}
    </section>
  );
}
