import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, extractErrorMessage, setInMemoryAuthToken } from '../services/api';
import { User, UserRole } from '../types';

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  company?: string;
  designation?: string;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get<{ user: User | null }>('/auth/session');
      setUser(res.data.user);
    } catch {
      setUser(null);
      setToken(null);
      setInMemoryAuthToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    try {
      const res = await api.post<{ token: string; user: User }>('/auth/login', { email, password });
      setInMemoryAuthToken(res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Invalid email or password'));
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<User> => {
    try {
      const res = await api.post<{ token: string; user: User }>('/auth/register', payload);
      setInMemoryAuthToken(res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Could not complete registration'));
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore network failure on logout
    } finally {
      setInMemoryAuthToken(null);
      setToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
