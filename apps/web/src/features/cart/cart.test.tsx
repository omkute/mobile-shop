import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import type { AuthUser, Cart } from '@volt/contracts';
import { renderApp } from '../../test/render-app';
import { server } from '../../test/server';

const signedInUser = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  role: 'CUSTOMER',
} satisfies AuthUser;

function cartWithOneItem(): Cart {
  return {
    items: [
      {
        productId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
        quantity: 2,
        product: {
          id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
          slug: 'iphone-15',
          brand: 'Apple',
          model: 'iPhone 15',
          description: 'A test iPhone.',
          price: { amountCents: 7_990_000, currency: 'INR' },
          stock: 5,
          imageUrl: '/images/iphone-15.svg',
          specs: { storageGb: 128, ramGb: 6, displayInches: 6.1, color: 'Blue' },
        },
        unitPrice: { amountCents: 7_990_000, currency: 'INR' },
        lineTotal: { amountCents: 15_980_000, currency: 'INR' },
      },
    ],
    total: { amountCents: 15_980_000, currency: 'INR' },
  };
}

describe('cart flow', () => {
  it('shows an Add to Cart button on the product page when in stock', async () => {
    renderApp(['/products/iphone-15']);
    expect(await screen.findByRole('button', { name: /add to cart/i })).toBeInTheDocument();
  });

  it('shows sold out and no add button when out of stock', async () => {
    renderApp(['/products/pixel-8a']);
    expect(await screen.findByText('Pixel 8a')).toBeInTheDocument();
    expect(await screen.findByText(/restocking soon/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add to cart/i })).not.toBeInTheDocument();
  });

  it('redirects to sign in when adding to cart while unauthenticated', async () => {
    const user = userEvent.setup();
    server.use(
      http.post('*/api/cart/items', () =>
        HttpResponse.json({ error: { code: 'UNAUTHENTICATED' } }, { status: 401 }),
      ),
    );
    renderApp(['/products/iphone-15']);
    await user.click(await screen.findByRole('button', { name: /add to cart/i }));
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('adds to cart and shows the updated cart count in the header', async () => {
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json(signedInUser)),
      http.get('*/api/cart', () =>
        HttpResponse.json({ items: [], total: { amountCents: 0, currency: 'INR' } }),
      ),
      http.post('*/api/cart/items', () => HttpResponse.json(cartWithOneItem())),
    );
    const user = userEvent.setup();
    renderApp(['/products/iphone-15']);
    await user.click(await screen.findByRole('button', { name: /add to cart/i }));
    await waitFor(() => expect(screen.getByRole('banner')).toHaveTextContent(/Cart \(2\)/));
  });

  it('requires authentication for the cart page', async () => {
    renderApp(['/cart']);
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('shows cart items, quantities, and live total when signed in', async () => {
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json(signedInUser)),
      http.get('*/api/cart', () => HttpResponse.json(cartWithOneItem())),
    );
    renderApp(['/cart']);
    expect(await screen.findByText('iPhone 15')).toBeInTheDocument();
    expect(within(screen.getByRole('list')).getByText('2')).toBeInTheDocument();
    expect(screen.getByText(/Total:.*₹1,59,800/)).toBeInTheDocument();
  });

  it('increments quantity optimistically and rolls back on insufficient stock', async () => {
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json(signedInUser)),
      http.get('*/api/cart', () => HttpResponse.json(cartWithOneItem())),
      http.patch('*/api/cart/items/:productId', async () => {
        return HttpResponse.json(
          {
            error: {
              code: 'INSUFFICIENT_STOCK',
              message: 'Insufficient stock',
              details: { availableStock: 2 },
            },
          },
          { status: 409 },
        );
      }),
    );
    const user = userEvent.setup();
    renderApp(['/cart']);
    await screen.findByText('iPhone 15');
    const inc = screen.getByRole('button', { name: /increase quantity/i });
    await user.click(inc);
    expect(await screen.findByRole('alert')).toHaveTextContent(/not enough stock/i);
    // Quantity rolls back to 2 after the failed update
    await waitFor(() =>
      expect(within(screen.getByRole('list')).getByText('2')).toBeInTheDocument(),
    );
  });

  it('removes an item from the cart', async () => {
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json(signedInUser)),
      http.get('*/api/cart', () => HttpResponse.json(cartWithOneItem())),
      http.delete('*/api/cart/items/:productId', () =>
        HttpResponse.json({ items: [], total: { amountCents: 0, currency: 'INR' } }),
      ),
    );
    const user = userEvent.setup();
    renderApp(['/cart']);
    await screen.findByText('iPhone 15');
    await user.click(screen.getByRole('button', { name: /remove/i }));
    expect(await screen.findByText(/empty|no items/i)).toBeInTheDocument();
  });
});
