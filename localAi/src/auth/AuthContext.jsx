import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { clearAuthStorage, readAuthFromStorage, writeAuthToStorage } from '../utils/authStorage';
import { getSession, login as apiLogin, loginWithOtp as apiLoginWithOtp, logout as apiLogout, register as apiRegister } from '../services/auth';
import { ApiError } from '../utils/api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading');
  const [user, setUser] = useState(null);

  const bootstrap = useCallback(async () => {
    const stored = readAuthFromStorage();
    if (!stored.token) {
      setUser(null);
      setStatus('anonymous');
      return;
    }

    setUser(stored.user || null);
    setStatus('authenticated');

    try {
      const data = await getSession();
      setUser(data?.user || null);
      setStatus(data?.user ? 'authenticated' : 'anonymous');
      if (!data?.user) clearAuthStorage();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearAuthStorage();
        setUser(null);
        setStatus('anonymous');
        return;
      }
      setStatus('authenticated');
    }
  }, []);

  useEffect(() => {
    let active = true;
    const timeoutId = setTimeout(() => {
      if (!active) return;
      void bootstrap();
    }, 0);

    return () => {
      active = false;
      clearTimeout(timeoutId);
    };
  }, [bootstrap]);

  const login = useCallback(async ({ email, password, rememberMe }) => {
    const data = await apiLogin({ email, password });
    writeAuthToStorage({ token: data.token, user: data.user, rememberMe: !!rememberMe });
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  const loginWithOtp = useCallback(async ({ name, phone, location, rememberMe }) => {
    const data = await apiLoginWithOtp({ name, phone, location });
    writeAuthToStorage({ token: data.token, user: data.user, rememberMe: !!rememberMe });
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  const register = useCallback(async ({ email, password, name, rememberMe }) => {
    const data = await apiRegister({ email, password, name });
    await authService.login({ email, password });
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } catch {
      void 0;
    }
    clearAuthStorage();
    setUser(null);
    setStatus('anonymous');
  }, []);

  const value = useMemo(() => {
    return {
      status,
      user,
      isAuthenticated: status === 'authenticated' && !!user,
      login,
      loginWithOtp,
      register,
      logout,
      refresh: bootstrap
    };
  }, [bootstrap, login, loginWithOtp, logout, register, status, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
