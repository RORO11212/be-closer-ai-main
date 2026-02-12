import { useCallback } from 'react';
import { useI18nStore } from '../stores/i18nStore';
import en from './en.json';
import he from './he.json';

type Locale = 'en' | 'he';

const translations: Record<Locale, Record<string, any>> = { en, he };

function getNestedValue(obj: Record<string, any>, path: string): string {
  const keys = path.split('.');
  let current: any = obj;
  for (const key of keys) {
    if (current == null || typeof current !== 'object') return path;
    current = current[key];
  }
  return typeof current === 'string' ? current : path;
}

export function t(key: string, locale?: Locale): string {
  const currentLocale = locale ?? useI18nStore.getState().locale;
  const result = getNestedValue(translations[currentLocale], key);
  if (result === key && currentLocale !== 'en') {
    return getNestedValue(translations.en, key);
  }
  return result;
}

export function useTranslation() {
  const locale = useI18nStore((s) => s.locale);
  const setLocale = useI18nStore((s) => s.setLocale);

  const translate = useCallback(
    (key: string) => {
      const result = getNestedValue(translations[locale], key);
      if (result === key && locale !== 'en') {
        return getNestedValue(translations.en, key);
      }
      return result;
    },
    [locale],
  );

  return { t: translate, locale, setLocale };
}
