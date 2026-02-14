import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Language, User } from '@manasbridge/shared';

const KEYS = {
  AUTH_TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  USER_DATA: 'user_data',
  LANGUAGE: 'language',
  ONBOARDING_COMPLETE: 'onboarding_complete',
} as const;

export async function getAuthToken(): Promise<string | null> {
  return AsyncStorage.getItem(KEYS.AUTH_TOKEN);
}

export async function setAuthToken(token: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.AUTH_TOKEN, token);
}

export async function getRefreshToken(): Promise<string | null> {
  return AsyncStorage.getItem(KEYS.REFRESH_TOKEN);
}

export async function setRefreshToken(token: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.REFRESH_TOKEN, token);
}

export async function getUserData(): Promise<User | null> {
  const raw = await AsyncStorage.getItem(KEYS.USER_DATA);
  if (!raw) return null;
  return JSON.parse(raw) as User;
}

export async function setUserData(user: User): Promise<void> {
  await AsyncStorage.setItem(KEYS.USER_DATA, JSON.stringify(user));
}

export async function getLanguage(): Promise<Language | null> {
  const lang = await AsyncStorage.getItem(KEYS.LANGUAGE);
  if (!lang) return null;
  return lang as Language;
}

export async function setLanguage(language: Language): Promise<void> {
  await AsyncStorage.setItem(KEYS.LANGUAGE, language);
}

export async function getOnboardingComplete(): Promise<boolean> {
  const value = await AsyncStorage.getItem(KEYS.ONBOARDING_COMPLETE);
  return value === 'true';
}

export async function setOnboardingComplete(complete: boolean): Promise<void> {
  await AsyncStorage.setItem(KEYS.ONBOARDING_COMPLETE, String(complete));
}

export async function clearAll(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(KEYS));
}
