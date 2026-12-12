import { productListSchema, type ProductListResponse } from '@volt/contracts';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function fetchProductList(signal?: AbortSignal): Promise<ProductListResponse> {
  const response = await fetch('/api/products?pageSize=12', {
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new ApiError(response.status, 'The catalog is taking a moment. Please try again.');
  }

  return productListSchema.parse(await response.json());
}
