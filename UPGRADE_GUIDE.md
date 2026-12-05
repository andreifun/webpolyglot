# Upgrade Guide

## 2.x to 3.0

`I18nProvider`, `useTranslation` and the `translations` and `config` props work
as before. Three things changed.

### Location detection is removed

`getLocationBasedLanguages`, `getTimezoneBasedLanguages` and
`getBrowserLanguageWithFallback` are gone. The first asked the browser for the
visitor's GPS position and sent it to a third-party service. To suggest a
language from a country your app already knows (for example a customer's
billing country), call `suggestLanguage`:

```ts
import { suggestLanguage } from 'webpolyglot/core';

suggestLanguage('MD', ['en', 'ro']); // 'ro'
```

### `t` takes variables and plurals

`t(key)` still returns the string or the key. `t(key, vars)` fills `{name}`
placeholders, and `vars.count` picks a plural form from an object of Intl
plural categories:

```json
{ "nights": { "one": "{count} night", "other": "{count} nights" } }
```

```tsx
t('nights', { count: 3 }); // "3 nights"
```

### Render the server's language

Choose the language on the server and pass it to the provider, so the first
render and the client agree:

```tsx
// app/layout.tsx
import { getLanguage } from 'webpolyglot/next';
import { config } from './i18n';
import { WebPolyglotProvider } from './webpolyglot-provider';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const language = await getLanguage(config);
  return (
    <html lang={language}>
      <body>
        <WebPolyglotProvider language={language}>{children}</WebPolyglotProvider>
      </body>
    </html>
  );
}
```

`setLanguage` now also writes a cookie named after `storageKey` (default
`language`), which `getLanguage` reads.

## 1.x to 2.0

WebPolyglot 2.0 reset the package around one `webpolyglot` package and the
`npx webpolyglot@latest init` command. Remove loader-based setup, run `init`,
and follow the generated `webpolyglot.setup.md`.
