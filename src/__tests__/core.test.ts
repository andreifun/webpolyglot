/**
 * @jest-environment node
 */
import {
  interpolate,
  languageCookie,
  languageFromHeaders,
  negotiateLanguage,
  parseAcceptLanguage,
  readCookie,
  suggestLanguage,
  translate,
  translator,
  type PolyglotConfig,
} from '../core';

const config: PolyglotConfig<'en' | 'ro' | 'pl'> = {
  defaultLanguage: 'en',
  intlLocales: { ro: 'ro-RO' },
  storageKey: 'lang',
  dictionaries: {
    en: {
      greeting: 'Hello, {name}',
      nights: { one: '{count} night', other: '{count} nights' },
      onlyEnglish: 'English only',
    },
    ro: {
      greeting: 'Bună, {name}',
      nights: { one: '{count} noapte', few: '{count} nopți', other: '{count} de nopți' },
    },
    pl: {
      nights: { one: '{count} noc', few: '{count} noce', many: '{count} nocy', other: '{count} nocy' },
    },
  },
};

describe('translate', () => {
  it('fills variables', () => {
    expect(translate(config, 'ro', 'greeting', { name: 'Ana' })).toBe('Bună, Ana');
    expect(interpolate('{a} and {b}', { a: 1 })).toBe('1 and {b}');
  });

  it("uses each language's plural forms", () => {
    expect(translate(config, 'en', 'nights', { count: 1 })).toBe('1 night');
    expect(translate(config, 'en', 'nights', { count: 5 })).toBe('5 nights');
    expect(translate(config, 'ro', 'nights', { count: 2 })).toBe('2 nopți');
    expect(translate(config, 'ro', 'nights', { count: 20 })).toBe('20 de nopți');
    expect(translate(config, 'pl', 'nights', { count: 3 })).toBe('3 noce');
    expect(translate(config, 'pl', 'nights', { count: 5 })).toBe('5 nocy');
  });

  it('reads a dotted key stored as one property, and nested keys', () => {
    const flat: PolyglotConfig = {
      defaultLanguage: 'en',
      dictionaries: {
        en: { 'error.offline': 'Offline', 'status.Needs attention': 'Needs attention', menu: { open: 'Open' } },
        ro: { 'error.offline': 'Fără conexiune' },
      },
    };
    expect(translate(flat, 'ro', 'error.offline')).toBe('Fără conexiune');
    expect(translate(flat, 'ro', 'status.Needs attention')).toBe('Needs attention');
    expect(translate(flat, 'en', 'menu.open')).toBe('Open');
    expect(translate(flat, 'en', 'menu.toString')).toBe('menu.toString');
  });

  it('falls back to the default language, then the key', () => {
    expect(translate(config, 'ro', 'onlyEnglish')).toBe('English only');
    expect(translator(config, 'ro')('missing.key')).toBe('missing.key');
  });
});

describe('choosing a language', () => {
  it('reads Accept-Language in order of preference', () => {
    expect(parseAcceptLanguage('ro-RO,ro;q=0.9,en;q=0.8')).toEqual(['ro-ro', 'ro', 'en']);
    expect(parseAcceptLanguage('en;q=0.5, de')).toEqual(['de', 'en']);
    expect(parseAcceptLanguage('*, fr;q=0')).toEqual([]);
    expect(parseAcceptLanguage(null)).toEqual([]);
  });

  it('matches a regional dictionary before its base language', () => {
    const regional: PolyglotConfig<'en' | 'pt-br'> = {
      dictionaries: { en: {}, 'pt-br': {} },
      defaultLanguage: 'en',
    };
    expect(negotiateLanguage(regional, { acceptLanguage: 'pt-BR,pt;q=0.9,en;q=0.8' })).toBe('pt-br');
    expect(negotiateLanguage(config, { acceptLanguage: 'ro-RO,en;q=0.8' })).toBe('ro');
  });

  it('prefers the saved choice, then the browser, then the suggestion', () => {
    expect(negotiateLanguage(config, { saved: 'pl', acceptLanguage: 'ro' })).toBe('pl');
    expect(negotiateLanguage(config, { saved: 'xx', acceptLanguage: 'de, ro;q=0.5' })).toBe('ro');
    expect(negotiateLanguage(config, { acceptLanguage: 'de', suggested: 'ro' })).toBe('ro');
    expect(negotiateLanguage(config, {})).toBe('en');
  });

  it('reads a request', () => {
    const headers = new Map([
      ['cookie', 'theme=dark; lang=ro'],
      ['accept-language', 'pl'],
    ]);
    expect(languageFromHeaders(config, { get: (name) => headers.get(name) ?? null })).toBe('ro');
    expect(readCookie('a=1; lang=pl', 'lang')).toBe('pl');
    expect(readCookie('a=1', 'lang')).toBeNull();
  });

  it('saves a choice for a year', () => {
    expect(languageCookie(config, 'ro')).toBe('lang=ro; Path=/; Max-Age=31536000; SameSite=Lax');
  });

  it('suggests a supported language for a country', () => {
    expect(suggestLanguage('MD', ['en', 'ro'])).toBe('ro');
    expect(suggestLanguage('CH', ['en', 'it', 'de'])).toBe('it');
    expect(suggestLanguage('EE', ['en', 'ro'])).toBeNull();
  });
});
