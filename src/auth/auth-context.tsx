import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import * as authApi from '@/api/auth';
import { setUnauthorizedHandler } from '@/api/client';
import type { AuthResponse, User } from '@/api/types';

import {
  clearSession,
  loadSession,
  saveSession,
  type Session,
} from './session-storage';

type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; session: Session };

interface AuthContextValue {
  isLoading: boolean;
  isSignedIn: boolean;
  user: User | null;
  token: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    loadSession()
      .catch(() => null)
      .then((session) =>
        setState(session ? { status: 'signedIn', session } : { status: 'signedOut' }),
      );
  }, []);

  const signOut = useCallback(async () => {
    await clearSession();
    setState({ status: 'signedOut' });
  }, []);

  // Token vencido o usuario borrado: el backend responde 401 y se vuelve al login
  useEffect(() => {
    setUnauthorizedHandler(() => void signOut());
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const start = useCallback(async ({ accessToken, user }: AuthResponse) => {
    const session = { token: accessToken, user };
    await saveSession(session);
    setState({ status: 'signedIn', session });
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) =>
      start(await authApi.login(email, password)),
    [start],
  );

  const signUp = useCallback(
    async (email: string, password: string, name?: string) =>
      start(await authApi.register(email, password, name)),
    [start],
  );

  const value = useMemo<AuthContextValue>(() => {
    const session = state.status === 'signedIn' ? state.session : null;
    return {
      isLoading: state.status === 'loading',
      isSignedIn: session !== null,
      user: session?.user ?? null,
      token: session?.token ?? null,
      signIn,
      signUp,
      signOut,
    };
  }, [state, signIn, signUp, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>.');
  }
  return context;
}
