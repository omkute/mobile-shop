import { createContext, useContext, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Cart } from '@volt/contracts';
import { useAuth } from '../auth/use-auth';
import { addToCart, fetchCart, removeCartItem, updateCartItem } from './api';

const CART_QUERY_KEY = ['cart'] as const;

interface CartContextValue {
  cart: Cart | undefined;
  isLoading: boolean;
  addItem: (productId: string, quantity: number) => Promise<Cart>;
  updateItem: (productId: string, quantity: number) => Promise<Cart>;
  removeItem: (productId: string) => Promise<Cart>;
  isUpdating: boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: CART_QUERY_KEY,
    queryFn: fetchCart,
    enabled: Boolean(user),
    retry: false,
  });

  const addMutation = useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) =>
      addToCart(productId, quantity),
    onSuccess(data) {
      queryClient.setQueryData(CART_QUERY_KEY, data);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) =>
      updateCartItem(productId, quantity),
    onMutate: async ({ productId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
      const previous = queryClient.getQueryData<Cart>(CART_QUERY_KEY);
      if (previous) {
        let nextItems = previous.items.map((item) =>
          item.productId === productId
            ? {
                ...item,
                quantity,
                lineTotal: {
                  amountCents: item.unitPrice.amountCents * quantity,
                  currency: 'INR' as const,
                },
              }
            : item,
        );
        // If quantity is 0, keep optimistic as removed? Keep as 0 for now, rollback will restore.
        if (quantity === 0) {
          nextItems = nextItems.filter((item) => item.productId !== productId);
        }
        const nextTotal = nextItems.reduce((sum, item) => sum + item.lineTotal.amountCents, 0);
        queryClient.setQueryData<Cart>(CART_QUERY_KEY, {
          items: nextItems,
          total: { amountCents: nextTotal, currency: 'INR' },
        });
      }
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(CART_QUERY_KEY, context.previous);
    },
    onSuccess(data) {
      queryClient.setQueryData(CART_QUERY_KEY, data);
    },
  });

  const removeMutation = useMutation({
    mutationFn: (productId: string) => removeCartItem(productId),
    onMutate: async (productId) => {
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
      const previous = queryClient.getQueryData<Cart>(CART_QUERY_KEY);
      if (previous) {
        const nextItems = previous.items.filter((item) => item.productId !== productId);
        const nextTotal = nextItems.reduce((sum, item) => sum + item.lineTotal.amountCents, 0);
        queryClient.setQueryData<Cart>(CART_QUERY_KEY, {
          items: nextItems,
          total: { amountCents: nextTotal, currency: 'INR' },
        });
      }
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(CART_QUERY_KEY, context.previous);
    },
    onSuccess(data) {
      queryClient.setQueryData(CART_QUERY_KEY, data);
    },
  });

  async function addItem(productId: string, quantity: number) {
    return addMutation.mutateAsync({ productId, quantity });
  }

  async function updateItem(productId: string, quantity: number) {
    return updateMutation.mutateAsync({ productId, quantity });
  }

  async function removeItem(productId: string) {
    return removeMutation.mutateAsync(productId);
  }

  return (
    <CartContext.Provider
      value={{
        cart: query.data,
        isLoading: query.isPending && Boolean(user),
        addItem,
        updateItem,
        removeItem,
        isUpdating: addMutation.isPending || updateMutation.isPending || removeMutation.isPending,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
}
