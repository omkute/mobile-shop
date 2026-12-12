import { HttpResponse, http } from 'msw';
import type { ProductListResponse, ProductSummary } from '@volt/contracts';

const iphone: ProductSummary = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  slug: 'iphone-15',
  brand: 'Apple',
  model: 'iPhone 15',
  description: 'A test iPhone.',
  price: { amountCents: 7_990_000, currency: 'INR' },
  stock: 2,
  imageUrl: '/images/iphone-15.svg',
  specs: { storageGb: 128, ramGb: 6, displayInches: 6.1, color: 'Blue' },
};

const pixel: ProductSummary = {
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  slug: 'pixel-8a',
  brand: 'Google',
  model: 'Pixel 8a',
  description: 'A test Pixel.',
  price: { amountCents: 4_999_900, currency: 'INR' },
  stock: 0,
  imageUrl: '/images/pixel-8a.svg',
  specs: { storageGb: 128, ramGb: 8, displayInches: 6.1, color: 'Bay' },
};

export const sampleProductList: ProductListResponse = {
  items: [iphone, pixel],
  page: 1,
  pageSize: 12,
  total: 2,
  totalPages: 1,
};

export const handlers = [
  http.get('*/api/auth/me', () => {
    return HttpResponse.json(
      { error: { code: 'UNAUTHENTICATED', message: 'Authentication required' } },
      { status: 401 },
    );
  }),
  http.get('*/api/cart', () => {
    return HttpResponse.json({ items: [], total: { amountCents: 0, currency: 'INR' } });
  }),
  http.get('*/api/products', () => {
    return HttpResponse.json(sampleProductList);
  }),
  http.get('*/api/products/:slug', ({ params }) => {
    const product = sampleProductList.items.find((item) => item.slug === params.slug);
    if (!product) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Product not found' } },
        { status: 404 },
      );
    }
    return HttpResponse.json(product);
  }),
];
