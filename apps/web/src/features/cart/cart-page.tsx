import { useState } from 'react';
import { ApiError } from '../../lib/api';
import { useCart } from './cart-context';
import { formatMoney } from '../catalog/product-format';

export function CartPage() {
  const { cart, isLoading, updateItem, removeItem } = useCart();
  const [error, setError] = useState<string | null>(null);

  if (isLoading) {
    return (
      <section className="cart-page" aria-busy="true">
        <p role="status">Loading your cart…</p>
      </section>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <section className="cart-page" aria-labelledby="cart-heading">
        <h1 id="cart-heading">Your cart</h1>
        <p>Your cart is empty.</p>
      </section>
    );
  }

  async function handleQuantity(productId: string, next: number) {
    setError(null);
    try {
      await updateItem(productId, next);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INSUFFICIENT_STOCK') {
        setError('Not enough stock for that quantity.');
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Could not update your cart. Please try again.');
      }
    }
  }

  async function handleRemove(productId: string) {
    setError(null);
    try {
      await removeItem(productId);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError('Could not remove that item.');
    }
  }

  return (
    <section className="cart-page" aria-labelledby="cart-heading">
      <h1 id="cart-heading">Your cart</h1>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <ul className="cart-list">
        {cart.items.map((item) => (
          <li key={item.productId} className="cart-item">
            <div className="cart-item__info">
              <p className="cart-item__brand">{item.product.brand}</p>
              <h2>{item.product.model}</h2>
              <p className="price">{formatMoney(item.unitPrice)}</p>
              <p>Line total: {formatMoney(item.lineTotal)}</p>
            </div>
            <div className="cart-item__actions">
              <div
                className="quantity-stepper"
                role="group"
                aria-label={`Quantity for ${item.product.model}`}
              >
                <button
                  type="button"
                  aria-label="decrease quantity"
                  onClick={() => void handleQuantity(item.productId, item.quantity - 1)}
                  disabled={item.quantity <= 0}
                >
                  −
                </button>
                <span aria-live="polite">{item.quantity}</span>
                <button
                  type="button"
                  aria-label="increase quantity"
                  onClick={() => void handleQuantity(item.productId, item.quantity + 1)}
                  disabled={item.quantity >= 10}
                >
                  +
                </button>
              </div>
              <button
                type="button"
                className="text-link"
                onClick={() => void handleRemove(item.productId)}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p className="cart-total">Total: {formatMoney(cart.total)}</p>
    </section>
  );
}
