import {
  authUserSchema,
  loginInputSchema,
  registerInputSchema,
  type AuthUser,
  type LoginInput,
  type RegisterInput,
} from '@volt/contracts';

import { parseApiError } from '../../lib/api';

async function postAuth(path: string, payload: unknown): Promise<AuthUser> {
  const response = await fetch(path, {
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

export async function register(input: RegisterInput): Promise<AuthUser> {
  const payload = registerInputSchema.parse({
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    password: input.password,
  });

  return postAuth('/api/auth/register', payload);
}

export async function login(input: LoginInput): Promise<AuthUser> {
  const payload = loginInputSchema.parse({
    email: input.email.trim().toLowerCase(),
    password: input.password,
  });

  return postAuth('/api/auth/login', payload);
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const response = await fetch('/api/auth/me', {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  });

  if (response.status === 401) return null;
  if (!response.ok) throw await parseApiError(response);

  return authUserSchema.parse(await response.json());
}

export async function logout(): Promise<void> {
  const response = await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) throw await parseApiError(response);
}
