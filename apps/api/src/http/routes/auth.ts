import { registerInputSchema } from '@volt/contracts';
import { Router } from 'express';
import { EmailAlreadyTakenError } from '../../application/errors';
import type { PasswordHasher } from '../../application/ports/password-hasher';
import type { SessionTokenIssuer } from '../../application/ports/session-token';
import type { UserRepository } from '../../application/ports/user-repository';
import { RegisterUser } from '../../application/use-cases/register-user';
import { AppError } from '../errors';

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

  router.post('/register', async (req, res) => {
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

    res.cookie('volt_session', result.token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 3600 * 1000,
      secure: cookieSecure,
    });

    res.status(201).json(result.user);
  });

  return router;
}
