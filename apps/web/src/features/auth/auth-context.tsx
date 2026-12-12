import { createContext, useContext, useState, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import type { AuthUser, LoginInput, RegisterInput } from '@volt/contracts';
import { login as loginRequest, register as registerRequest } from './api';

interface AuthContextValue {
  user: AuthUser | null;
  register: (input: RegisterInput) => Promise<AuthUser>;
  login: (input: LoginInput) => Promise<AuthUser>;
  isRegistering: boolean;
  isLoggingIn: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  const registerMutation = useMutation({ mutationFn: registerRequest });
  const loginMutation = useMutation({ mutationFn: loginRequest });

  async function register(input: RegisterInput): Promise<AuthUser> {
    const registered = await registerMutation.mutateAsync(input);
    setUser(registered);
    return registered;
  }

  async function login(input: LoginInput): Promise<AuthUser> {
    const signedIn = await loginMutation.mutateAsync(input);
    setUser(signedIn);
    return signedIn;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        register,
        login,
        isRegistering: registerMutation.isPending,
        isLoggingIn: loginMutation.isPending,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
