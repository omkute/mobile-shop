import { loginInputSchema, registerInputSchema } from '@volt/contracts';
import { Router } from 'express';
import { EmailAlreadyTakenError, InvalidCredentialsError } from '../../application/errors';
import type { PasswordHasher } from '../../application/ports/password-hasher';
import type { SessionTokenIssuer } from '../../application/ports/session-token';
import type { UserRepository } from '../../application/ports/user-repository';
import { LoginUser } from '../../application/use-cases/login-user';
import { RegisterUser } from '../../application/use-cases/register-user';
import { AppError } from '../errors';
import { createRateLimiter } from '../rate-limit';
import { setSessionCookie } from '../session-cookie';

export interface AuthRoutesDependencies {
  users: UserRepository;
  passwordHasher: PasswordHasher;
  sessionTokens: SessionTokenIssuer;
  cookieSecure?: boolean;
}

export function createAuthRoutes({
  users,
  passwordHasher,
  sessionTokens,
  cookieSecure = false,
}: AuthRoutesDependencies): Router {
  const router = Router();
  const registerUser = new RegisterUser(users, passwordHasher, sessionTokens);
  const loginUser = new LoginUser(users, passwordHasher, sessionTokens);
  const authRateLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30 });

  router.post('/register', authRateLimit, async (req, res) => {
    const input = registerInputSchema.parse(req.body);
    let result;
    try {
      result = await registerUser.execute(input);
    } catch (error) {
      if (error instanceof EmailAlreadyTakenError) {
        throw new AppError(409, 'EMAIL_TAKEN', 'Email is already taken');
      }
      throw error;
    }

    setSessionCookie(res, result.token, cookieSecure);
    res.status(201).json(result.user);
  });

  router.post('/login', authRateLimit, async (req, res) => {
    const input = loginInputSchema.parse(req.body);
    let result;
    try {
      result = await loginUser.execute(input);
    } catch (error) {
      if (error instanceof InvalidCredentialsError) {
        throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
      }
      throw error;
    }

    setSessionCookie(res, result.token, cookieSecure);
    res.status(200).json(result.user);
  });

  return router;
}
