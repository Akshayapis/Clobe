import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getAuthToken, setAuthToken } from '../api/client';
import type { SubscriptionPlan, UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  plan: SubscriptionPlan | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    companyName: string;
    mobile: string;
    email: string;
    password: string;
    referralCode?: string;
    acceptTerms: boolean;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: UserProfile; plan: SubscriptionPlan }>('/api/auth/me');
      setUser(data.user);
      setPlan(data.plan);
    } catch {
      setUser(null);
      setPlan(null);
      setAuthToken(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      if (getAuthToken()) {
        await refreshUser();
      } else {
        // Check cookie session silently
        try {
          const data = await apiRequest<{ user: UserProfile; plan: SubscriptionPlan }>('/api/auth/me');
          setUser(data.user);
          setPlan(data.plan);
        } catch {
          setUser(null);
          setPlan(null);
        }
      }
      setLoading(false);
    })();
  }, [refreshUser]);

  const login = async (identifier: string, password: string) => {
    const data = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    setAuthToken(data.token);
    await refreshUser();
  };

  const register = async (payload: {
    name: string;
    companyName: string;
    mobile: string;
    email: string;
    password: string;
    referralCode?: string;
    acceptTerms: boolean;
  }) => {
    const data = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(data.token);
    await refreshUser();
  };

  const logout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthToken(null);
    setUser(null);
    setPlan(null);
  };

  return (
    <AuthContext.Provider value={{ user, plan, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
