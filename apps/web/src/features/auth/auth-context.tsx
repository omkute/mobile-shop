import { createContext, useContext, useState, type ReactNode } from 'react';
import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import type { AuthUser, RegisterInput } from '@volt/contracts';
import { register as registerRequest } from './api';

interface AuthContextValue {
  user: AuthUser | null;
  register: (input: RegisterInput) => Promise<AuthUser>;
  registerMutation: UseMutationResult<AuthUser, Error, RegisterInput>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  const registerMutation = useMutation({
    mutationFn: registerRequest,
  });

  async function register(input: RegisterInput): Promise<AuthUser> {
    const registered = await registerMutation.mutateAsync(input);
    setUser(registered);
    return registered;
  }

  return (
    <AuthContext.Provider value={{ user, register, registerMutation }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
