import { z } from 'zod';

export const moneySchema = z.object({
  amountCents: z.number().int().nonnegative(),
  currency: z.literal('INR'),
});

export const productSpecsSchema = z.object({
  storageGb: z.number().int().positive(),
  ramGb: z.number().int().positive(),
  displayInches: z.number().positive(),
  color: z.string().min(1),
});

export const productSummarySchema = z.object({
  id: z.uuid(),
  slug: z.string().min(1),
  brand: z.string().min(1),
  model: z.string().min(1),
  description: z.string().min(1),
  price: moneySchema,
  stock: z.number().int().nonnegative(),
  imageUrl: z.string().min(1),
  specs: productSpecsSchema,
});

export const productListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export const productListSchema = z.object({
  items: z.array(productSummarySchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export type ProductSpecs = z.infer<typeof productSpecsSchema>;
export type ProductSummary = z.infer<typeof productSummarySchema>;
export type ProductListQuery = z.infer<typeof productListQuerySchema>;
export type ProductListResponse = z.infer<typeof productListSchema>;
