/**
 * The pure part of WebPolyglot: dictionaries, `{name}` variables, plural
 * forms, the fallback chain and choosing a language from a request. It
 * imports nothing, so it runs in React Server Components, route handlers,
 * edge workers and Node scripts.
 */

export interface Translations {
  [key: string]: string | Translations;
}

/** Values for `{name}` placeholders. `count` also picks the plural form. */
export type Vars = Record<string, string | number>;

export type TranslateFunction = (key: string, vars?: Vars) => string;

export interface PolyglotConfig<L extends string = string> {
  /** One dictionary per language. Its keys are the supported languages. */
  dictionaries: Record<L, Translations>;
  /** Used when a key is missing and when nothing better is known. */
  defaultLanguage: L;
  /** BCP 47 tag per language for plurals, dates and numbers. Defaults to the code. */
  intlLocales?: Partial<Record<L, string>>;
  /** Cookie name the server reads and storage key the browser keeps. */
  storageKey?: string;
}

export const DEFAULT_STORAGE_KEY = 'language';

export function languagesOf<L extends string>(config: PolyglotConfig<L>): L[] {
  return Object.keys(config.dictionaries) as L[];
}

export function isLanguage<L extends string>(
  config: PolyglotConfig<L>,
  value: unknown
): value is L {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(config.dictionaries, value);
}

export function intlLocale<L extends string>(config: PolyglotConfig<L>, language: L): string {
  return config.intlLocales?.[language] ?? language;
}

/** Fills `{name}` placeholders; unknown names are left as written. */
export function interpolate(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
  );
}

/**
 * Reads a dotted key, either stored as one property (`"error.offline"`) or as
 * nested objects; the property wins. A value that is an object of Intl plural categories
 * (`{ "one": "{count} night", "other": "{count} nights" }`) is resolved with
 * `count`, so each language uses its own plural forms.
 */
export function lookup(
  dictionary: Translations | undefined,
  key: string,
  locale: string,
  count?: number
): string | undefined {
  if (!dictionary) return undefined;
  let node: string | Translations | undefined = Object.prototype.hasOwnProperty.call(dictionary, key)
    ? dictionary[key]
    : undefined;
  if (node === undefined) {
    node = dictionary;
    for (const part of key.split('.')) {
      if (!node || typeof node !== 'object' || !Object.prototype.hasOwnProperty.call(node, part)) return undefined;
      node = node[part];
    }
  }
  if (typeof node === 'string') return node;
  if (node && typeof node === 'object' && count !== undefined) {
    const form = new Intl.PluralRules(locale).select(count);
    const chosen = node[form] ?? node.other;
    return typeof chosen === 'string' ? chosen : undefined;
  }
  return undefined;
}

/** A key in a language, then in the default language, then the key itself. */
export function translate<L extends string>(
  config: PolyglotConfig<L>,
  language: L,
  key: string,
  vars?: Vars
): string {
  const count = typeof vars?.count === 'number' ? vars.count : undefined;
  const text =
    lookup(config.dictionaries[language], key, intlLocale(config, language), count) ??
    lookup(
      config.dictionaries[config.defaultLanguage],
      key,
      intlLocale(config, config.defaultLanguage),
      count
    ) ??
    key;
  return interpolate(text, vars);
}

export function translator<L extends string>(
  config: PolyglotConfig<L>,
  language: L
): TranslateFunction {
  return (key, vars) => translate(config, language, key, vars);
}

/**
 * Language tags from an `Accept-Language` header, lowercased, most preferred
 * first (`pt-BR,ro;q=0.9` becomes `['pt-br', 'ro']`).
 */
export function parseAcceptLanguage(header: string | null | undefined): string[] {
  if (!header) return [];
  return header
    .split(',')
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(';');
      const q = params.map((param) => param.trim()).find((param) => param.startsWith('q='));
      const quality = q ? Number(q.slice(2)) : 1;
      return { code: tag.trim().toLowerCase(), quality, index };
    })
    .filter(({ code, quality }) => code && code !== '*' && quality > 0 && !Number.isNaN(quality))
    .sort((a, b) => b.quality - a.quality || a.index - b.index)
    .map(({ code }) => code);
}

/** A cookie's value from a `Cookie` header. */
export function readCookie(header: string | null | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) {
      try {
        return decodeURIComponent(part.slice(index + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

/**
 * The language to use: the saved choice, then the browser's preferences,
 * then `suggested` (for example from the visitor's country, see
 * `suggestLanguage`), then the default language.
 */
export function negotiateLanguage<L extends string>(
  config: PolyglotConfig<L>,
  input: { saved?: string | null; acceptLanguage?: string | null; suggested?: string | null }
): L {
  if (isLanguage(config, input.saved)) return input.saved;
  const keys = Object.keys(config.dictionaries) as L[];
  const supported = (tag: string) => keys.find((key) => key.toLowerCase() === tag);
  for (const tag of parseAcceptLanguage(input.acceptLanguage)) {
    // The exact tag first (`pt-br`), then its base language (`pt`).
    const match = supported(tag) ?? supported(tag.split('-')[0]);
    if (match) return match;
  }
  if (isLanguage(config, input.suggested)) return input.suggested;
  return config.defaultLanguage;
}

/** `negotiateLanguage` from a request's `Cookie` and `Accept-Language` headers. */
export function languageFromHeaders<L extends string>(
  config: PolyglotConfig<L>,
  headers: { get(name: string): string | null },
  suggested?: string | null
): L {
  return negotiateLanguage(config, {
    saved: readCookie(headers.get('cookie'), config.storageKey ?? DEFAULT_STORAGE_KEY),
    acceptLanguage: headers.get('accept-language'),
    suggested,
  });
}

/** A `Set-Cookie` value that saves a language choice for a year. */
export function languageCookie<L extends string>(config: PolyglotConfig<L>, language: L): string {
  const name = config.storageKey ?? DEFAULT_STORAGE_KEY;
  return `${name}=${encodeURIComponent(language)}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export {
  LANGUAGES,
  getLanguageByCode,
  getLanguagesByCountry,
  getPopularLanguages,
  searchLanguages,
  suggestLanguage,
} from './languages';
export type { LanguageInfo } from './languages';
