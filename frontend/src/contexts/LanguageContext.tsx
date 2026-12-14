<<<<<<< Updated upstream
import React, { createContext, useContext, useCallback, useEffect } from 'react';
=======
import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
>>>>>>> Stashed changes
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';
import {
  DEFAULT_LANGUAGE,
<<<<<<< Updated upstream
=======
  LANGUAGE_STORAGE_KEY,
>>>>>>> Stashed changes
  SUPPORTED_LANGUAGES,
  isAppLanguage,
  type AppLanguage,
  type LanguageMeta,
} from '../i18n/types';
import type { TranslateFn } from '../i18n/helpers';

interface LanguageContextType {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  currentMeta: LanguageMeta;
  supportedLanguages: LanguageMeta[];
  t: TranslateFn;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t: i18nT, i18n: activeI18n } = useTranslation();

<<<<<<< Updated upstream
  const resolvedLang = activeI18n.resolvedLanguage || activeI18n.language;
  const language: AppLanguage = isAppLanguage(resolvedLang) ? resolvedLang : DEFAULT_LANGUAGE;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = useCallback(
    (lang: AppLanguage) => {
      if (isAppLanguage(lang)) {
        void i18n.changeLanguage(lang);
      }
    },
    []
  );

  const currentMeta =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  const t: TranslateFn = useCallback(
    (key, optionsOrFallback, fallback) => {
      if (typeof optionsOrFallback === 'string') {
        return i18nT(key, { defaultValue: optionsOrFallback });
      }
      if (optionsOrFallback && typeof optionsOrFallback === 'object') {
        return i18nT(key, {
          ...optionsOrFallback,
          ...(fallback ? { defaultValue: fallback } : {}),
        });
      }
      return i18nT(key);
    },
    [i18nT]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        currentMeta,
        supportedLanguages: SUPPORTED_LANGUAGES,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
=======
  const resolvedLanguage: AppLanguage = isAppLanguage(activeI18n.resolvedLanguage)
    ? activeI18n.resolvedLanguage
    : isAppLanguage(activeI18n.language)
      ? activeI18n.language
      : DEFAULT_LANGUAGE;

  const setLanguage = useCallback(
    (lang: AppLanguage) => {
      if (!isAppLanguage(lang)) return;
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
      } catch {
        // ignore storage errors
      }
      void activeI18n.changeLanguage(lang);
    },
    [activeI18n]
  );

  useEffect(() => {
    document.documentElement.lang = resolvedLanguage;
  }, [resolvedLanguage]);

  const currentMeta = useMemo(
    () => SUPPORTED_LANGUAGES.find((l) => l.code === resolvedLanguage) || SUPPORTED_LANGUAGES[0],
    [resolvedLanguage]
>>>>>>> Stashed changes
  );

  const t: TranslateFn = useCallback(
    (path, optionsOrFallback, fallback) => {
      if (typeof optionsOrFallback === 'string') {
        return i18nT(path, { defaultValue: optionsOrFallback });
      }
      if (optionsOrFallback && typeof optionsOrFallback === 'object') {
        return i18nT(path, {
          ...optionsOrFallback,
          ...(fallback ? { defaultValue: fallback } : {}),
        });
      }
      return fallback ? i18nT(path, { defaultValue: fallback }) : i18nT(path);
    },
    [i18nT]
  );

  // Keep external i18next instance synchronized on mount
  useEffect(() => {
    if (i18n.language !== resolvedLanguage) {
      document.documentElement.lang = resolvedLanguage;
    }
  }, [resolvedLanguage]);

  const contextValue = useMemo<LanguageContextType>(
    () => ({
      language: resolvedLanguage,
      setLanguage,
      currentMeta,
      supportedLanguages: SUPPORTED_LANGUAGES,
      t,
    }),
    [resolvedLanguage, setLanguage, currentMeta, t]
  );

  return <LanguageContext.Provider value={contextValue}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextType {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
