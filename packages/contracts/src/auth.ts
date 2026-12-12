import { z } from 'zod';

export const authRoleSchema = z.enum(['CUSTOMER', 'ADMIN']);

export const authUserSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(100),
  email: z.string().email().max(254),
  role: authRoleSchema,
});

export const registerInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .max(100, 'Name must be at most 100 characters.'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .toLowerCase()
    .email('Enter a valid email address.')
    .max(254, 'Email must be at most 254 characters.'),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters.')
    .max(128, 'Password must be at most 128 characters.'),
});

export const loginInputSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .toLowerCase()
    .email('Enter a valid email address.')
    .max(254, 'Email must be at most 254 characters.'),
  password: z
    .string()
    .min(1, 'Password is required.')
    .max(128, 'Password must be at most 128 characters.'),
});

export type AuthRole = z.infer<typeof authRoleSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type RegisterInput = z.infer<typeof registerInputSchema>;
