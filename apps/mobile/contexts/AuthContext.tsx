import { createContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { User } from '@manasbridge/shared';
import {
  getAuthToken,
  getUserData,
  setUserData,
  clearAll,
  getOnboardingComplete,
} from '../lib/storage';
import { get, verifyOtp } from '../lib/api-client';

interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  onboardingComplete: boolean;
  login: (firebaseIdToken: string) => Promise<void>;
  devLogin: () => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setOnboardingDone: () => void;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: true,
  onboardingComplete: false,
  login: async () => {},
  devLogin: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
  setOnboardingDone: () => {},
});

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [onboardingComplete, setOnboardingComplete] = useState(false);

  useEffect(() => {
    async function restore() {
      try {
        const [token, storedUser, onboarded] = await Promise.all([
          getAuthToken(),
          getUserData(),
          getOnboardingComplete(),
        ]);
        if (token) {
          setAccessToken(token);
          if (storedUser) setUser(storedUser);
        }
        setOnboardingComplete(onboarded);
      } finally {
        setIsLoading(false);
      }
    }
    restore();
  }, []);

  const login = useCallback(async (firebaseIdToken: string) => {
    const result = await verifyOtp(firebaseIdToken);
    if (result.success && result.data) {
      setAccessToken(result.data.access_token);
      const profileResult = await get<User>('/users/me');
      if (profileResult.success && profileResult.data) {
        setUser(profileResult.data);
        await setUserData(profileResult.data);
      }
    } else {
      throw new Error(result.error ?? 'Login failed');
    }
  }, []);

  const devLogin = useCallback(async () => {
    const mockUser: User = {
      _id: 'dev_user_1',
      phone: '+919999999999',
      name: 'Dev User',
      age: 30,
      gender: 'other',
      language: 'en',
      district: 'Test District',
      state: 'Test State',
      abha_id: null,
      asha_worker_phone: null,
      emergency_contact_phone: null,
      created_at: new Date().toISOString(),
      last_screening_at: null,
      consent_given_at: new Date().toISOString(),
    };
    setUser(mockUser);
    setAccessToken('dev_token');
    await setUserData(mockUser);
  }, []);

  const logout = useCallback(async () => {
    await clearAll();
    setUser(null);
    setAccessToken(null);
    setOnboardingComplete(false);
  }, []);

  const refreshUser = useCallback(async () => {
    const result = await get<User>('/users/me');
    if (result.success && result.data) {
      setUser(result.data);
      await setUserData(result.data);
    }
  }, []);

  const setOnboardingDone = useCallback(() => {
    setOnboardingComplete(true);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isAuthenticated: !!accessToken,
        isLoading,
        onboardingComplete,
        login,
        devLogin,
        logout,
        refreshUser,
        setOnboardingDone,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
