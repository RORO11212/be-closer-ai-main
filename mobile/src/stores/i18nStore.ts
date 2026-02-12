import { create } from 'zustand';
import { getLocales } from 'expo-localization';

type Locale = 'en' | 'he';

interface I18nState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  isRTL: boolean;
}

const deviceLocale = getLocales()[0]?.languageCode ?? 'en';
const initialLocale: Locale = deviceLocale === 'he' ? 'he' : 'en';

export const useI18nStore = create<I18nState>((set) => ({
  locale: initialLocale,
  isRTL: initialLocale === 'he',
  setLocale: (locale: Locale) =>
    set({ locale, isRTL: locale === 'he' }),
}));
