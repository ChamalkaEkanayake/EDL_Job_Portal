export type AppLanguage = 'en' | 'si' | 'ta';

export interface LanguageMeta {
  code: AppLanguage;
  name: string;
  nativeName: string;
  shortName: string;
  locale: string;
}

<<<<<<< Updated upstream
export const DEFAULT_LANGUAGE: AppLanguage = 'en';
export const LANGUAGE_STORAGE_KEY = 'edl_language';

=======
export const LANGUAGE_STORAGE_KEY = 'edl_language';

export const DEFAULT_LANGUAGE: AppLanguage = 'en';

>>>>>>> Stashed changes
export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    shortName: 'EN',
<<<<<<< Updated upstream
    locale: 'en-US',
=======
    locale: 'en-LK',
>>>>>>> Stashed changes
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

<<<<<<< Updated upstream
export function isAppLanguage(value: string | null | undefined): value is AppLanguage {
  return value === 'en' || value === 'si' || value === 'ta';
}
=======
export const isAppLanguage = (value: unknown): value is AppLanguage =>
  value === 'en' || value === 'si' || value === 'ta';
>>>>>>> Stashed changes
