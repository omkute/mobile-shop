import { z } from 'zod';

export const authRoleSchema = z.enum(['CUSTOMER', 'ADMIN']);

export const authUserSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(100),
  email: z.string().email().max(254),
  role: authRoleSchema,
});

export const registerInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(10).max(128),
});

export type AuthRole = z.infer<typeof authRoleSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type RegisterInput = z.infer<typeof registerInputSchema>;
