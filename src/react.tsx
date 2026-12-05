'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import {
  DEFAULT_STORAGE_KEY,
  intlLocale,
  isLanguage,
  languageCookie,
  translate,
  type PolyglotConfig,
  type Translations,
  type Vars,
} from './core';
import { getBrowserLanguage, getStoredLanguage, saveLanguage } from './utils';
import type { I18nConfig, I18nContextType, Language } from './types';

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export interface I18nProviderProps {
  children: React.ReactNode;
  translations: Record<Language, Translations>;
  config?: I18nConfig;
  /**
   * The language the server rendered with (`webpolyglot/next` or
   * `languageFromHeaders`). When given, the provider starts in it and does
   * not switch on mount, so the page never flickers between languages.
   */
  language?: Language;
}

export function I18nProvider({ children, translations, config = {}, language: initial }: I18nProviderProps) {
  const { defaultLanguage = 'en', storageKey = DEFAULT_STORAGE_KEY, fallbackLanguage = 'en', intlLocales } = config;
  const polyglot = useMemo<PolyglotConfig>(
    () => ({ dictionaries: translations, defaultLanguage: fallbackLanguage, intlLocales, storageKey }),
    [translations, fallbackLanguage, intlLocales, storageKey]
  );
  const availableLanguages = useMemo(() => Object.keys(translations) as Language[], [translations]);
  const [language, setLanguageState] = useState<Language>(
    isLanguage(polyglot, initial) ? initial : defaultLanguage
  );

  // When the server renders with a new language (after `saveLanguageChoice`),
  // follow it. Renders that pass the same language keep any local choice.
  const serverLanguage = useRef(initial);
  useEffect(() => {
    if (initial === serverLanguage.current) return;
    serverLanguage.current = initial;
    if (isLanguage(polyglot, initial)) setLanguageState(initial);
  }, [polyglot, initial]);

  // Without a server choice, pick up a saved choice or the browser's language.
  useEffect(() => {
    if (isLanguage(polyglot, initial)) return;
    const stored = getStoredLanguage(storageKey);
    if (isLanguage(polyglot, stored)) setLanguageState(stored);
    else if (isLanguage(polyglot, getBrowserLanguage())) setLanguageState(getBrowserLanguage());
    else if (isLanguage(polyglot, fallbackLanguage)) setLanguageState(fallbackLanguage);
  }, [polyglot, initial, storageKey, fallbackLanguage]);

  const setLanguage = useCallback(
    (next: Language) => {
      if (!isLanguage(polyglot, next)) {
        console.warn(`Language "${next}" is not available. Available languages: ${availableLanguages.join(', ')}`);
        return;
      }
      setLanguageState(next);
      saveLanguage(next, storageKey);
      if (typeof document !== 'undefined') document.cookie = languageCookie(polyglot, next);
    },
    [polyglot, availableLanguages, storageKey]
  );

  const value = useMemo<I18nContextType>(() => {
    const current = isLanguage(polyglot, language) ? language : fallbackLanguage;
    return {
      language: current,
      intl: intlLocale(polyglot, current),
      setLanguage,
      t: (key: string, vars?: Vars) => translate(polyglot, current, key, vars),
      availableLanguages,
    };
  }, [polyglot, language, fallbackLanguage, setLanguage, availableLanguages]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useTranslation(): I18nContextType {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error('useTranslation must be used within an I18nProvider');
  }
  return context;
}
