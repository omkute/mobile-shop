import { createContext } from 'react';
import type { AuthUser, LoginInput, RegisterInput } from '@volt/contracts';

export interface AuthContextValue {
  user: AuthUser | null;
  isHydrating: boolean;
  register: (input: RegisterInput) => Promise<AuthUser>;
  login: (input: LoginInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
  isRegistering: boolean;
  isLoggingIn: boolean;
  isLoggingOut: boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
