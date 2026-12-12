import {
  productListSchema,
  productSummarySchema,
  type ProductListResponse,
  type ProductSummary,
} from '@volt/contracts';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function parseApiError(response: Response): Promise<ApiError> {
  let code = 'UNKNOWN_ERROR';
  let message = 'Request failed. Please try again.';
  try {
    const body = (await response.json()) as { error?: { code?: string; message?: string } };
    if (body.error?.code) code = body.error.code;
    if (body.error?.message) message = body.error.message;
  } catch {
    // Keep the fallback for non-JSON responses.
  }
  return new ApiError(response.status, code, message);
}

export interface ProductListParams {
  q?: string;
  brand?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}

function buildProductListSearch(params: ProductListParams): string {
  const search = new URLSearchParams();
  if (params.q) search.set('q', params.q);
  if (params.brand) search.set('brand', params.brand);
  if (params.minPrice) search.set('minPrice', params.minPrice);
  if (params.maxPrice) search.set('maxPrice', params.maxPrice);
  if (params.sort && params.sort !== 'newest') search.set('sort', params.sort);
  search.set('page', String(params.page ?? 1));
  search.set('pageSize', String(params.pageSize ?? 12));
  return search.toString();
}

export async function fetchProductList(
  params: ProductListParams = {},
  signal?: AbortSignal,
): Promise<ProductListResponse> {
  const response = await fetch(`/api/products?${buildProductListSearch(params)}`, {
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new ApiError(
      response.status,
      'CATALOG_ERROR',
      'The catalog is taking a moment. Please try again.',
    );
  }

  return productListSchema.parse(await response.json());
}

export async function fetchProductDetail(
  slug: string,
  signal?: AbortSignal,
): Promise<ProductSummary> {
  const response = await fetch(`/api/products/${encodeURIComponent(slug)}`, {
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new ApiError(
      response.status,
      'PRODUCT_ERROR',
      'We could not load this phone. Please try again.',
    );
  }

  return productSummarySchema.parse(await response.json());
}
