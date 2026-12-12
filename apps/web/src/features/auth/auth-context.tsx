import { createContext, useContext, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AuthUser, LoginInput, RegisterInput } from '@volt/contracts';
import {
  fetchCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
} from './api';

const AUTH_QUERY_KEY = ['auth', 'me'] as const;

interface AuthContextValue {
  user: AuthUser | null;
  isHydrating: boolean;
  register: (input: RegisterInput) => Promise<AuthUser>;
  login: (input: LoginInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
  isRegistering: boolean;
  isLoggingIn: boolean;
  isLoggingOut: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const meQuery = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: fetchCurrentUser,
    retry: false,
    staleTime: 60_000,
  });

  const registerMutation = useMutation({ mutationFn: registerRequest });
  const loginMutation = useMutation({ mutationFn: loginRequest });
  const logoutMutation = useMutation({ mutationFn: logoutRequest });

  async function adoptUser(user: AuthUser): Promise<void> {
    await queryClient.cancelQueries({ queryKey: AUTH_QUERY_KEY });
    queryClient.setQueryData(AUTH_QUERY_KEY, user);
  }

  async function register(input: RegisterInput): Promise<AuthUser> {
    const registered = await registerMutation.mutateAsync(input);
    await adoptUser(registered);
    return registered;
  }

  async function login(input: LoginInput): Promise<AuthUser> {
    const signedIn = await loginMutation.mutateAsync(input);
    await adoptUser(signedIn);
    return signedIn;
  }

  async function logout(): Promise<void> {
    await logoutMutation.mutateAsync();
    queryClient.setQueryData(AUTH_QUERY_KEY, null);
  }

  return (
    <AuthContext.Provider
      value={{
        user: meQuery.data ?? null,
        isHydrating: meQuery.isPending,
        register,
        login,
        logout,
        isRegistering: registerMutation.isPending,
        isLoggingIn: loginMutation.isPending,
        isLoggingOut: logoutMutation.isPending,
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
