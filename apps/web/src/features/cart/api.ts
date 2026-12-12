import { cartSchema, type Cart } from '@volt/contracts';
import { parseApiError } from '../../lib/api';

export async function fetchCart(): Promise<Cart> {
  const response = await fetch('/api/cart', {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  });
  if (!response.ok) throw await parseApiError(response);
  return cartSchema.parse(await response.json());
}

export async function addToCart(productId: string, quantity: number): Promise<Cart> {
  const response = await fetch('/api/cart/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ productId, quantity }),
  });
  if (!response.ok) throw await parseApiError(response);
  return cartSchema.parse(await response.json());
}

export async function updateCartItem(productId: string, quantity: number): Promise<Cart> {
  const response = await fetch(`/api/cart/items/${encodeURIComponent(productId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ quantity }),
  });
  if (!response.ok) throw await parseApiError(response);
  return cartSchema.parse(await response.json());
}

export async function removeCartItem(productId: string): Promise<Cart> {
  const response = await fetch(`/api/cart/items/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
    headers: { Accept: 'application/json' },
    credentials: 'include',
  });
  if (!response.ok) throw await parseApiError(response);
  return cartSchema.parse(await response.json());
}
