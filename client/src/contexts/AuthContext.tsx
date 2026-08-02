import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import type { User, UserRole } from '../types';
import * as authApi from '../api/auth';
import type { RegisterData } from '../api/auth';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  isLoading: boolean;
  role: UserRole | null;
}

export interface AuthContextValue extends AuthState {
  login: (email: string, password: string, returnUrl?: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  loginAsGuest: () => Promise<void>;
  loginWithGoogle: (data: { credential: string }) => Promise<void>;
  loginWithApple: (data: { identityToken: string }) => Promise<void>;
  refreshToken: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: localStorage.getItem('token'),
    isAuthenticated: false,
    isGuest: false,
    isLoading: true,
    role: null,
  });

  const setAuth = useCallback((user: User, token: string) => {
    localStorage.setItem('token', token);
    setState({
      user,
      token,
      isAuthenticated: true,
      isGuest: false,
      isLoading: false,
      role: user.role,
    });
  }, []);

  const clearAuth = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isGuest: false,
      isLoading: false,
      role: null,
    });
  }, []);

  // Hydrate on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setState((s) => ({ ...s, isLoading: false }));
      return;
    }
    authApi
      .getMe()
      .then((res) => {
        if (res.success && res.data) {
          setAuth(res.data, token);
        } else {
          clearAuth();
        }
      })
      .catch(() => {
        clearAuth();
      });
  }, [setAuth, clearAuth]);

  const login = useCallback(
    async (email: string, password: string, returnUrl?: string) => {
      const res = await authApi.login({ email, password });
      if (res.success && res.data) {
        setAuth(res.data.user, res.data.token);
        if (returnUrl) {
          window.location.href = returnUrl;
        } else {
          // Default redirect by role
          const role = res.data.user.role;
          if (role === 'superadmin') {
            window.location.href = '/admin/dashboard';
          } else if (role === 'merchant') {
            window.location.href = '/merchant/dashboard';
          } else {
            window.location.href = '/';
          }
        }
      } else {
        throw new Error(res.error || 'Login failed');
      }
    },
    [setAuth]
  );

  const register = useCallback(
    async (data: RegisterData) => {
      const res = await authApi.register(data);
      if (res.success && res.data) {
        setAuth(res.data.user, res.data.token);
        window.location.href = '/';
      } else {
        throw new Error(res.error || 'Registration failed');
      }
    },
    [setAuth]
  );

  const logout = useCallback(() => {
    const role = state.role;
    clearAuth();
    if (role === 'superadmin') {
      window.location.href = '/admin/login';
    } else if (role === 'merchant') {
      window.location.href = '/merchant/login';
    } else {
      window.location.href = '/login';
    }
  }, [state.role, clearAuth]);

  const loginAsGuest = useCallback(async () => {
    await authApi.loginAsGuest();
    // Guest mode = anonymous, not authenticated.
    // The /auth/guest call is harmless; we ignore its response.
    localStorage.removeItem('token');
    setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isGuest: true,
      isLoading: false,
      role: null,
    });
    window.location.href = '/';
  }, []);

  const loginWithGoogle = useCallback(
    async (data: { credential: string }) => {
      const res = await authApi.loginWithGoogle(data);
      if (res.success && res.data) {
        setAuth(res.data.user, res.data.token);
        window.location.href = '/';
      } else {
        throw new Error(res.error || 'Google login failed');
      }
    },
    [setAuth]
  );

  const loginWithApple = useCallback(
    async (data: { identityToken: string }) => {
      const res = await authApi.loginWithApple(data);
      if (res.success && res.data) {
        setAuth(res.data.user, res.data.token);
        window.location.href = '/';
      } else {
        throw new Error(res.error || 'Apple login failed');
      }
    },
    [setAuth]
  );

  const refreshToken = useCallback(async () => {
    try {
      const res = await authApi.refresh();
      if (res.success && res.data) {
        const token = res.data.token;
        localStorage.setItem('token', token);
        setState((s) => ({ ...s, token }));
      }
    } catch {
      clearAuth();
    }
  }, [clearAuth]);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      login,
      register,
      logout,
      loginAsGuest,
      loginWithGoogle,
      loginWithApple,
      refreshToken,
    }),
    [state, login, register, logout, loginAsGuest, loginWithGoogle, loginWithApple, refreshToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
