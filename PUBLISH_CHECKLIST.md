# Publish Checklist

## Before publishing

- `npm ci`
- `npm run verify`
- confirm `README.md` matches the current CLI and API
- confirm `npm pack --json` produces one clean root tarball
- confirm the tarball contains:
  - `dist/index.js`
  - `dist/index.mjs`
  - `dist/index.d.ts`
  - `dist/core.mjs`, `dist/react.mjs`, `dist/next.mjs` and their `.js` and `.d.ts` files
  - `dist/cli/index.js`
- confirm the tarball does not contain stale artifacts such as:
  - `dist/loaders.d.ts`
  - `dist/setupTests.d.ts`
  - old CLI package metadata

## Publishing

Releases publish from GitHub Actions (`.github/workflows/publish.yml`) with npm
trusted publishing, so no npm token is stored anywhere.

One-time setup on npmjs.com: open the `webpolyglot` package, then Settings,
Trusted publisher, GitHub Actions, and enter repository
`andreifun/webpolyglot` and workflow `publish.yml`.

To release, bump `version` in `package.json` and `CHANGELOG.md`, merge to
`main`, then publish a GitHub release tagged `v<version>`. The workflow
checks that the tag matches `package.json`, runs `npm run verify`, and
publishes with provenance.

## After publishing

- test `npx webpolyglot@latest init` in a fresh temp project
- verify `webpolyglot add <language>` and `webpolyglot list`
- verify the npm page shows the latest README
