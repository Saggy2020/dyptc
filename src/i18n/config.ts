export const SUPPORTED_LOCALES = ['en', 'hi', 'mr'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: AppLocale = 'en';
export const LOCALE_COOKIE_NAME = 'kaamsetu_locale';

export interface LocaleMeta {
  code: AppLocale;
  nativeLabel: string;
  englishLabel: string;
  shortTag: string;
}

/**
 * Extensible language registry.
 * To add another Indian language (e.g., Tamil 'ta', Kannada 'kn', Bengali 'bn'),
 * append its metadata here and add `src/messages/<code>.json`.
 */
export const LOCALE_REGISTRY: Record<AppLocale, LocaleMeta> = {
  en: {
    code: 'en',
    nativeLabel: 'English',
    englishLabel: 'English',
    shortTag: 'EN',
  },
  hi: {
    code: 'hi',
    nativeLabel: 'हिन्दी',
    englishLabel: 'Hindi',
    shortTag: 'हि',
  },
  mr: {
    code: 'mr',
    nativeLabel: 'मराठी',
    englishLabel: 'Marathi',
    shortTag: 'म',
  },
};

export function isValidLocale(value: string | undefined | null): value is AppLocale {
  return Boolean(value && (SUPPORTED_LOCALES as readonly string[]).includes(value));
}
