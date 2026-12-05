// React provider and hook, plus everything from `webpolyglot/core`.
// Server code that must not load React imports `webpolyglot/core`.
export type { Language, I18nConfig, I18nContextType } from './types';
export { I18nProvider, useTranslation } from './react';
export type { I18nProviderProps } from './react';
export { getNestedTranslation, getBrowserLanguage, getStoredLanguage, saveLanguage } from './utils';
export * from './core';
