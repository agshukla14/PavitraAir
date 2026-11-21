import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, OnboardingPayload } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  onboardingCompleted: boolean;
  login: (data: { email: string; password: string }) => Promise<User>;
  register: (data: { full_name: string; email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  submitOnboarding: (data: OnboardingPayload) => Promise<User>;
  updateUserLocally: (updatedUser: User) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize and verify session on initial mount
  const refreshUser = useCallback(async (): Promise<User | null> => {
    const token = api.getToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return null;
    }

    try {
      const res = await api.getCurrentUser();
      if (res.success && res.data) {
        setUser(res.data);
        return res.data;
      } else {
        api.setToken(null);
        setUser(null);
        return null;
      }
    } catch (err) {
      console.warn('[AuthProvider] Session verification failed, clearing token:', err);
      api.setToken(null);
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (data: { email: string; password: string }): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await api.login(data);
      if (res.success && res.data?.user) {
        setUser(res.data.user);
        return res.data.user;
      }
      throw new Error(res.message || 'Login failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: {
    full_name: string;
    email: string;
    password: string;
  }): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await api.register(data);
      if (res.success && res.data?.user) {
        setUser(res.data.user);
        return res.data.user;
      }
      throw new Error(res.message || 'Registration failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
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
  const onboardingCompleted = Boolean(user?.profile?.onboarding_completed);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        onboardingCompleted,
        login,
        register,
        logout,
        refreshUser,
        submitOnboarding,
        updateUserLocally,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const useAuthSafe = (): AuthContextType | null => {
  return useContext(AuthContext) ?? null;
};
