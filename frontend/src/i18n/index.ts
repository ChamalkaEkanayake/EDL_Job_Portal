import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  isAppLanguage,
  type AppLanguage,
} from './types';

import enCore from './locales/en/core.json';
import enAuth from './locales/en/auth.json';
import enApplicant from './locales/en/applicant.json';
import enDirector from './locales/en/director.json';
import enHr from './locales/en/hr.json';
import enAdmin from './locales/en/admin.json';

import siCore from './locales/si/core.json';
import siAuth from './locales/si/auth.json';
import siApplicant from './locales/si/applicant.json';
import siDirector from './locales/si/director.json';
import siHr from './locales/si/hr.json';
import siAdmin from './locales/si/admin.json';

import taCore from './locales/ta/core.json';
import taAuth from './locales/ta/auth.json';
import taApplicant from './locales/ta/applicant.json';
import taDirector from './locales/ta/director.json';
import taHr from './locales/ta/hr.json';
import taAdmin from './locales/ta/admin.json';

export const resources = {
  en: {
    translation: {
      ...enCore,
      ...enAuth,
      ...enApplicant,
      ...enDirector,
      ...enHr,
      ...enAdmin,
    },
  },
  si: {
    translation: {
      ...siCore,
      ...siAuth,
      ...siApplicant,
      ...siDirector,
      ...siHr,
      ...siAdmin,
    },
  },
  ta: {
    translation: {
      ...taCore,
      ...taAuth,
      ...taApplicant,
      ...taDirector,
      ...taHr,
      ...taAdmin,
    },
  },
} as const;

export function getInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE;
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isAppLanguage(saved)) return saved;
  } catch {
    // ignore storage access issues
  }
  return DEFAULT_LANGUAGE;
}

const syncDocumentLanguage = (lng: string) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = isAppLanguage(lng) ? lng : DEFAULT_LANGUAGE;
  }
};

const initialLanguage = getInitialLanguage();

if (!i18next.isInitialized) {
  void i18next.use(initReactI18next).init({
    resources,
    lng: initialLanguage,
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: ['en', 'si', 'ta'],
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
    returnNull: false,
    returnEmptyString: false,
  });

  i18next.on('languageChanged', (lng) => {
    syncDocumentLanguage(lng);
    if (typeof window !== 'undefined' && isAppLanguage(lng)) {
      try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
      } catch {
        // ignore storage quota errors
      }
    }
  });
}

syncDocumentLanguage(initialLanguage);

export default i18next;
<<<<<<< Updated upstream

=======
>>>>>>> Stashed changes
