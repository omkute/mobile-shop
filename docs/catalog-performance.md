# Catalog query performance (M2)

Representative data: 10,000 products in `products` (9,500 `ACTIVE`,
500 `ARCHIVED`), generated with `generate_series` in a local PostgreSQL 17
database. Statistics refreshed with `ANALYZE products;`.

## Setup command

```sql
TRUNCATE TABLE products RESTART IDENTITY CASCADE;
INSERT INTO products (slug, brand, model, description, price_cents, stock, image_url, specs, status, created_at)
SELECT
  'phone-' || g,
  (ARRAY['Apple','Samsung','Google','OnePlus','Xiaomi'])[1 + (g % 5)],
  'Model ' || g,
  'Description ' || g,
  (5000 + (g % 1000) * 100)::int,
  (g % 10),
  '/images/test.svg',
  jsonb_build_object('storageGb', 128, 'ramGb', 8, 'displayInches', 6.1, 'color', 'Black'),
  CASE WHEN g % 20 = 0 THEN 'ARCHIVED' ELSE 'ACTIVE' END,
  now() - (g || ' minutes')::interval
FROM generate_series(1, 10000) AS g;
ANALYZE products;
```

## EXPLAIN commands and observed results

Default planner (`EXPLAIN (ANALYZE, BUFFERS)`):

1. Newest first pagination:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, slug, brand, model, price_cents, stock, created_at
FROM products
WHERE status = 'ACTIVE'
ORDER BY created_at DESC NULLS LAST, id DESC NULLS LAST
LIMIT 12 OFFSET 0;
```

Observed: `Index Scan using products_active_created_at_idx`, execution time ~0.10 ms.

2. Price ascending range:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, slug, brand, model, price_cents, stock, created_at
FROM products
WHERE status = 'ACTIVE'
  AND price_cents >= 50000
  AND price_cents <= 100000
ORDER BY price_cents ASC, id ASC
LIMIT 12 OFFSET 0;
```

Observed: `Index Scan using products_active_price_id_idx`, execution time ~0.04 ms.

3. Price descending:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, slug, brand, model, price_cents, stock, created_at
FROM products
WHERE status = 'ACTIVE'
ORDER BY price_cents DESC, id DESC
LIMIT 12 OFFSET 0;
```

Observed: `Index Scan Backward using products_active_price_id_idx`, execution time ~0.10 ms.

4. Case-insensitive exact brand:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, slug, brand, model, price_cents, stock, created_at
FROM products
WHERE status = 'ACTIVE'
  AND lower(brand) = lower('Apple')
ORDER BY created_at DESC NULLS LAST, id DESC NULLS LAST
LIMIT 12 OFFSET 0;
```

Observed: `Bitmap Index Scan on products_active_brand_lower_idx`, execution time ~1.0 ms.

5. Case-insensitive substring `q`:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, slug, brand, model, price_cents, stock, created_at
FROM products
WHERE status = 'ACTIVE'
  AND (lower(brand) LIKE '%model 500%' OR lower(model) LIKE '%model 500%')
ORDER BY created_at DESC NULLS LAST, id DESC NULLS LAST
LIMIT 12 OFFSET 0;
```

Observed: `BitmapOr` over `products_active_brand_trgm_idx` and
`products_active_model_trgm_idx`, execution time ~0.43 ms.

Diagnostic plan (index availability, not default behavior):

```sql
SET enable_seqscan = off;
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, slug, brand, model, price_cents, stock, created_at
FROM products
WHERE status = 'ACTIVE'
ORDER BY created_at DESC NULLS LAST, id DESC NULLS LAST
LIMIT 12 OFFSET 0;
RESET enable_seqscan;
```

Observed: `Index Only Scan using products_active_created_at_idx`,
execution time ~0.06 ms.

Notes:

- The newest-pagination index uses `NULLS LAST` to match the generated
  `ORDER BY ... NULLS LAST` SQL, allowing an index-only scan.
- With 95% of rows active, the default planner may choose a sequential scan
  for an unfiltered newest-first page because it is legitimately cheaper; the
  partial index remains available and is used when beneficial. The price,
  brand, and trigram indexes are used by the default planner for the more
  selective predicates above.
- No M7-scale seed feature was added; this uses an ad hoc local fixture.
