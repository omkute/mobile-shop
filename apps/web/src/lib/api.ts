import {
  productListSchema,
  productSummarySchema,
  type ProductListResponse,
  type ProductSummary,
} from '@volt/contracts';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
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
    throw new ApiError(response.status, 'The catalog is taking a moment. Please try again.');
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
    throw new ApiError(response.status, 'We could not load this phone. Please try again.');
  }

  return productSummarySchema.parse(await response.json());
}

export { register, registerUser, registerCustomer } from '../features/auth/api';
