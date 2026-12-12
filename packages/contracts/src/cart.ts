import { z } from 'zod';
import { productSummarySchema } from './product';

export const cartAddItemInputSchema = z.object({
  productId: z.uuid(),
  quantity: z.number().int().min(1).max(10),
});

export const cartUpdateItemInputSchema = z.object({
  quantity: z.number().int().min(0).max(10),
});

export const cartItemSchema = z.object({
  productId: z.uuid(),
  quantity: z.number().int().min(1).max(10),
  product: productSummarySchema,
  unitPrice: z.object({
    amountCents: z.number().int().nonnegative(),
    currency: z.literal('INR'),
  }),
  lineTotal: z.object({
    amountCents: z.number().int().nonnegative(),
    currency: z.literal('INR'),
  }),
});

export const cartSchema = z.object({
  items: z.array(cartItemSchema),
  total: z.object({
    amountCents: z.number().int().nonnegative(),
    currency: z.literal('INR'),
  }),
});

export type CartAddItemInput = z.infer<typeof cartAddItemInputSchema>;
export type CartUpdateItemInput = z.infer<typeof cartUpdateItemInputSchema>;
export type CartItem = z.infer<typeof cartItemSchema>;
export type Cart = z.infer<typeof cartSchema>;
