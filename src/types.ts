import type { Translations, Vars } from './core';

export type { Translations, Vars };

// Available languages - can be extended
export type Language = 'en' | 'es' | 'fr' | string;

// Configuration options for the I18n provider
export interface I18nConfig {
  /** The language before anything better is known. */
  defaultLanguage?: Language;
  /** localStorage key and cookie name for the chosen language. */
  storageKey?: string;
  /** Used when a key is missing in the current language. */
  fallbackLanguage?: Language;
  /** BCP 47 tag per language for plurals, dates and numbers. */
  intlLocales?: Record<Language, string>;
}

// Context type for the I18n provider
export interface I18nContextType {
  language: Language;
  /** The current language's BCP 47 tag, for Intl formatters. */
  intl: string;
  setLanguage: (lang: Language) => void;
  t: (key: string, vars?: Vars) => string;
  availableLanguages: Language[];
}
