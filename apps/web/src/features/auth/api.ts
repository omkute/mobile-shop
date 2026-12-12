import {
  authUserSchema,
  registerInputSchema,
  type AuthUser,
  type RegisterInput,
} from '@volt/contracts';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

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
    let code = 'UNKNOWN_ERROR';
    let message = 'Registration failed. Please try again.';
    try {
      const body = (await response.json()) as { error?: { code?: string; message?: string } };
      if (body.error?.code) code = body.error.code;
      if (body.error?.message) message = body.error.message;
    } catch {
      // Keep the fallback message for non-JSON responses.
    }
    throw new ApiError(response.status, code, message);
  }

  return authUserSchema.parse(await response.json());
}

export const registerUser = register;
export const registerCustomer = register;
