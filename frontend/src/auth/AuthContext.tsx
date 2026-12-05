import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError, type AuthUser } from '../services/api';

interface AuthState {
  user: AuthUser | null;
  /** True until the first session check has finished, so protected pages do not flash. */
  loading: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  register: (input: { fullName: string; email: string; password: string; acceptTerms: true }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .me()
      .then((data) => active && setUser(data.user))
      .catch((err) => {
        // 401 simply means "not logged in". Other errors also leave the user logged out.
        if (active && !(err instanceof ApiError && err.status === 401)) setUser(null);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string, rememberMe: boolean) => {
    const data = await api.login(email, password, rememberMe);
    setUser(data.user);
  }, []);

  const register = useCallback(async (input: { fullName: string; email: string; password: string; acceptTerms: true }) => {
    const data = await api.register(input);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
