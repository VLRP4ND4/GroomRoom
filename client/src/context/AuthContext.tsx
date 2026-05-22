import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  setSession: (user: User, token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const value = localStorage.getItem('groomroom_user');
    return value ? JSON.parse(value) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('groomroom_token'));

  const value = useMemo<AuthContextValue>(() => ({
    user,
    token,
    setSession: (nextUser, nextToken) => {
      setUser(nextUser);
      setToken(nextToken);
      localStorage.setItem('groomroom_user', JSON.stringify(nextUser));
      localStorage.setItem('groomroom_token', nextToken);
    },
    logout: () => {
      setUser(null);
      setToken(null);
      localStorage.removeItem('groomroom_user');
      localStorage.removeItem('groomroom_token');
    }
  }), [user, token]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
