export type AppLanguage = 'en' | 'si' | 'ta';

export interface LanguageMeta {
  code: AppLanguage;
  name: string;
  nativeName: string;
  shortName: string;
  locale: string;
}

export const DEFAULT_LANGUAGE: AppLanguage = 'en';
export const LANGUAGE_STORAGE_KEY = 'edl_language';

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    shortName: 'EN',
    locale: 'en-US',
  },
  {
    code: 'si',
    name: 'Sinhala',
    nativeName: 'සිංහල',
    shortName: 'සිං',
    locale: 'si-LK',
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    shortName: 'தமி',
    locale: 'ta-LK',
  },
];

export function isAppLanguage(value: string | null | undefined): value is AppLanguage {
  return value === 'en' || value === 'si' || value === 'ta';
}
