import { createContext } from 'react';
import type { Cart } from '@volt/contracts';

export interface CartContextValue {
  cart: Cart | undefined;
  isLoading: boolean;
  addItem: (productId: string, quantity: number) => Promise<Cart>;
  updateItem: (productId: string, quantity: number) => Promise<Cart>;
  removeItem: (productId: string) => Promise<Cart>;
  isUpdating: boolean;
}

export const CartContext = createContext<CartContextValue | null>(null);
