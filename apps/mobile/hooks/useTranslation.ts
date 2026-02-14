import { useCallback } from 'react';
import { useLanguage } from './useLanguage';
import { getTranslation } from '../lib/i18n/translations';

export function useTranslation() {
  const { language } = useLanguage();

  const t = useCallback(
    (key: string, params?: Record<string, string>) => {
      let text = getTranslation(key, language);
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          text = text.replace(`{${k}}`, v);
        }
      }
      return text;
    },
    [language],
  );

  return { t, language };
}
