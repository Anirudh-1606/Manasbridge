import { createContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { Language } from '@manasbridge/shared';
import { getLanguage, setLanguage as persistLanguage } from '../lib/storage';

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  isLoaded: boolean;
}

export const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => {},
  isLoaded: false,
});

interface LanguageProviderProps {
  children: ReactNode;
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  const [language, setLanguageState] = useState<Language>('en');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    getLanguage().then((stored) => {
      if (stored) setLanguageState(stored);
      setIsLoaded(true);
    });
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    persistLanguage(lang);
  }, []);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, isLoaded }}>
      {children}
    </LanguageContext.Provider>
  );
}
