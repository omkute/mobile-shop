import { Router } from 'express';
import {
  CartFullError,
  CartItemNotFoundError,
  InsufficientStockError,
  ProductNotFoundError,
} from '../../application/errors';
import type { CartRepository } from '../../application/ports/cart-repository';
import type { SessionTokenVerifier } from '../../application/ports/session-token';
import { createRequireAuth } from '../auth-middleware';
import { AppError } from '../errors';
import { cartAddItemInputSchema, cartUpdateItemInputSchema } from '@volt/contracts';
import { z } from 'zod';

export interface CartRoutesDependencies {
  carts: CartRepository;
  sessionVerifier: SessionTokenVerifier;
}

export function createCartRoutes({ carts, sessionVerifier }: CartRoutesDependencies): Router {
  const router = Router();
  const requireAuth = createRequireAuth(sessionVerifier);

  router.use(requireAuth);

  router.get('/', async (req, res) => {
    const cart = await carts.getCart(req.user!.id);
    res.status(200).json(cart);
  });

  router.post('/items', async (req, res) => {
    const input = cartAddItemInputSchema.parse(req.body);
    let cart;
    try {
      cart = await carts.addItem(req.user!.id, input.productId, input.quantity);
    } catch (error) {
      if (error instanceof ProductNotFoundError) {
        throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
      }
      if (error instanceof InsufficientStockError) {
        throw new AppError(409, 'INSUFFICIENT_STOCK', error.message, {
          availableStock: error.availableStock,
          available: error.availableStock,
        });
      }
      if (error instanceof CartFullError) {
        throw new AppError(409, 'CART_FULL', 'Cart can hold at most 20 distinct products');
      }
      throw error;
    }
    res.status(200).json(cart);
  });

  router.patch('/items/:productId', async (req, res) => {
    const { productId } = z.object({ productId: z.uuid() }).parse(req.params);
    const input = cartUpdateItemInputSchema.parse(req.body);
    let cart;
    try {
      cart = await carts.updateItem(req.user!.id, productId, input.quantity);
    } catch (error) {
      if (error instanceof CartItemNotFoundError) {
        throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found');
      }
      if (error instanceof ProductNotFoundError) {
        throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
      }
      if (error instanceof InsufficientStockError) {
        throw new AppError(409, 'INSUFFICIENT_STOCK', error.message, {
          availableStock: error.availableStock,
          available: error.availableStock,
        });
      }
      throw error;
    }
    res.status(200).json(cart);
  });

  router.delete('/items/:productId', async (req, res) => {
    const { productId } = z.object({ productId: z.uuid() }).parse(req.params);
    let cart;
    try {
      cart = await carts.removeItem(req.user!.id, productId);
    } catch (error) {
      if (error instanceof CartItemNotFoundError) {
        throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found');
      }
      throw error;
    }
    res.status(200).json(cart);
  });

  return router;
}
