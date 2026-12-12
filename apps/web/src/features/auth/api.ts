import {
  authUserSchema,
  registerInputSchema,
  type AuthUser,
  type RegisterInput,
} from '@volt/contracts';

import { ApiError, parseApiError } from '../../lib/api';

export async function register(input: RegisterInput): Promise<AuthUser> {
  const payload = registerInputSchema.parse({
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    password: input.password,
  });

  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await parseApiError(response);
  }

  return authUserSchema.parse(await response.json());
}
