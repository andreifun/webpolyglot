# Changelog

All notable changes to this project are documented here.

## [3.1.0] - 2026-12-17

### Added

- A dictionary can hold a dotted key as one property (`"error.offline": "Offline"`) as well as nested objects; the property wins when both exist

### Fixed

- A key that names an inherited object property (such as `toString`) is no longer read as a translation

## [3.0.0] - 2026-12-05

### Added

- `webpolyglot/core`: translation without React, for server components, route handlers, edge workers and scripts
- `{name}` variables and Intl plural forms in `t(key, vars)`
- `I18nProvider`'s `language` prop: start in the server's choice without switching on mount
- `intl` on `useTranslation()`: the current language's BCP 47 tag for Intl formatters
- `config.intlLocales` for plural rules and formatting per language
- `negotiateLanguage`, `languageFromHeaders`, `parseAcceptLanguage`, `readCookie`, `languageCookie`
- `suggestLanguage(country, supported)`: a supported language for a country the caller supplies
- `webpolyglot/next`: `getLanguage()` and `saveLanguageChoice()` for the App Router
- `setLanguage` also saves the choice in a cookie, so the server renders the same language
- releases publish from GitHub Actions with npm trusted publishing and provenance

### Removed

- `getLocationBasedLanguages`: it asked the browser for GPS coordinates and sent them to a third-party reverse-geocoding service
- `getTimezoneBasedLanguages` and `getBrowserLanguageWithFallback`

### Fixed

- the CLI build failed without `@types/fs-extra` and `@types/inquirer`

## [2.0.1] - 2026-04-07

### Fixed

- stopped bundling React JSX runtime internals into the published library output
- fixed a Next.js App Router + Turbopack crash on import with React 19
- added a packaging regression check to prevent published bundles from shipping React internals

## [2.0.0] - 2026-04-05

### Changed

- reset the product around a single `webpolyglot` package
- made `webpolyglot` the canonical CLI entrypoint
- changed init to generate provider/setup files instead of mutating app source
- added framework detection and package-manager detection
- added non-interactive init flags for automation and smoke testing
- cleaned publish artifacts and added tarball verification scripts

### Removed

- the old two-package mental model
- loader-era docs and stale generated declaration artifacts
- fragile auto-injection as a default setup path
