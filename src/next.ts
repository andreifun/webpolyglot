import { languageFromHeaders, type PolyglotConfig } from './core';

/**
 * The language for a Next.js server component, route handler or server
 * action: the saved cookie, then `Accept-Language`, then `suggested`, then
 * the default. Pass the result to `I18nProvider`'s `language`.
 */
export async function getLanguage<L extends string>(
  config: PolyglotConfig<L>,
  suggested?: string | null
): Promise<L> {
  const { headers } = await import('next/headers');
  return languageFromHeaders(config, await headers(), suggested);
}

/** Saves a language choice from a server action. */
export async function saveLanguageChoice<L extends string>(config: PolyglotConfig<L>, language: L): Promise<void> {
  const { cookies } = await import('next/headers');
  (await cookies()).set(config.storageKey ?? 'language', language, {
    path: '/',
    maxAge: 31536000,
    sameSite: 'lax',
  });
}
