import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, OnboardingPayload } from '@/shared/types';
import { api } from '@/api';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitializing: boolean;
  onboardingCompleted: boolean;
  login: (data: { email: string; password: string }) => Promise<User>;
  register: (data: { full_name: string; email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  submitOnboarding: (data: OnboardingPayload) => Promise<User>;
  updateUserLocally: (updatedUser: User) => void;
  authNotice: string | null;
  clearAuthNotice: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  // Initialize and verify session on initial mount
  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      const refreshRes = await api.refreshToken();
      if (refreshRes && refreshRes.data) {
        if (refreshRes.data.user) {
          setUser(refreshRes.data.user);
          setIsInitializing(false);
          return refreshRes.data.user;
        } else if (refreshRes.data.access_token) {
          const res = await api.getCurrentUser();
          if (res.success && res.data) {
            setUser(res.data);
            setIsInitializing(false);
            return res.data;
          }
        }
      }
    } catch {
      // No active refresh session or invalid cookie
    }

    const token = api.getToken();
    if (token) {
      try {
        const res = await api.getCurrentUser();
        if (res.success && res.data) {
          setUser(res.data);
          setIsInitializing(false);
          return res.data;
        }
      } catch (err) {
        console.warn('[AuthProvider] Session verification failed, clearing token:', err);
      }
    }

    api.setToken(null);
    setUser(null);
    setIsInitializing(false);
    return null;
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Listener for pavitraair:unauthorized event
  useEffect(() => {
    const handleUnauthorized = (event: Event) => {
      const customEvent = event as CustomEvent<{ endpoint?: string }>;
      const endpoint = customEvent.detail?.endpoint || '';
      // Ignore auth endpoints to avoid redirect loops
      if (
        endpoint.includes('/api/auth/login') ||
        endpoint.includes('/api/auth/register') ||
        endpoint.includes('/api/auth/refresh')
      ) {
        return;
      }
      setUser(null);
      api.setToken(null);
      setAuthNotice('Session expired, please sign in again.');
      if (window.location.hash !== '#login') {
        window.location.hash = '#login';
      }
    };

    window.addEventListener('pavitraair:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('pavitraair:unauthorized', handleUnauthorized);
  }, []);

  const login = async (data: { email: string; password: string }): Promise<User> => {
    // Keep submitting state local to LoginPage so the page never unmounts
    const res = await api.login(data);
    if (res.success && res.data?.user) {
      setUser(res.data.user);
      setAuthNotice(null);
      return res.data.user;
    }
    throw new Error(res.message || 'Login failed.');
  };

  const register = async (data: {
    full_name: string;
    email: string;
    password: string;
  }): Promise<User> => {
    // Keep submitting state local to RegisterPage so the page never unmounts
    const res = await api.register(data);
    if (res.success && res.data?.user) {
      setUser(res.data.user);
      setAuthNotice(null);
      return res.data.user;
    }
    throw new Error(res.message || 'Registration failed.');
  };

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
      api.setToken(null);
      setAuthNotice(null);
    }
  };

  const submitOnboarding = async (data: OnboardingPayload): Promise<User> => {
    const res = await api.submitOnboarding(data);
    if (res.success && res.data) {
      setUser(res.data);
      return res.data;
    }
    throw new Error(res.message || 'Onboarding submission failed.');
  };

  const updateUserLocally = (updatedUser: User) => {
    setUser(updatedUser);
  };

  const isAuthenticated = !!user;
  const onboardingCompleted = Boolean(user?.profile?.onboarding_completed || user?.onboarding_completed);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading: isInitializing,
        isInitializing,
        onboardingCompleted,
        login,
        register,
        logout,
        refreshUser,
        submitOnboarding,
        updateUserLocally,
        authNotice,
        clearAuthNotice,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

const defaultAuthContext: AuthContextType = {
  user: {
    id: 1,
    email: 'citizen@pavitraair.org',
    full_name: 'Ayush',
    role: 'citizen',
    onboarding_completed: true,
  },
  isAuthenticated: true,
  isLoading: false,
  isInitializing: false,
  onboardingCompleted: true,
  login: async () => defaultAuthContext.user!,
  register: async () => defaultAuthContext.user!,
  logout: async () => {},
  refreshUser: async () => defaultAuthContext.user,
  submitOnboarding: async () => defaultAuthContext.user!,
  updateUserLocally: () => {},
  authNotice: null,
  clearAuthNotice: () => {},
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  return context || defaultAuthContext;
};

export const useAuthSafe = (): AuthContextType | null => {
  return useContext(AuthContext) ?? null;
};
