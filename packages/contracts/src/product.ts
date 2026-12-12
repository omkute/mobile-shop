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

const optionalTrimmedTextSchema = z.preprocess(
  (value) => (typeof value === 'string' ? value.trim() : value),
  z
    .string()
    .transform((value) => (value === '' ? undefined : value))
    .optional(),
);

const rupeeAmountSchema = z
  .union([z.string(), z.number()])
  .transform((value) => (typeof value === 'number' ? value.toString().trim() : value.trim()))
  .refine((value) => /^\d+(\.\d{1,2})?$/.test(value), {
    message: 'must be a nonnegative amount with at most 2 decimal places',
  })
  .transform((value) => Number(value));

export const productListQuerySchema = z
  .object({
    q: optionalTrimmedTextSchema,
    brand: optionalTrimmedTextSchema,
    minPrice: z.preprocess(
      (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
      rupeeAmountSchema.optional(),
    ),
    maxPrice: z.preprocess(
      (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
      rupeeAmountSchema.optional(),
    ),
    sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(12),
  })
  .refine(
    (value) =>
      value.minPrice === undefined ||
      value.maxPrice === undefined ||
      value.minPrice <= value.maxPrice,
    {
      message: 'minPrice must not be greater than maxPrice',
      path: ['minPrice'],
    },
  );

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
