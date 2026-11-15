# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project: PrusaLink Printer Card

Home Assistant dashboard card (Lovelace custom card) for 3D printers connected through the core
**PrusaLink** integration. It is distributed through HACS (category `plugin`, shown as "Dashboard"; from
Home Assistant 2026.11 HACS is built in as the Marketplace).

Answer the maintainer in the language they write in. Code, comments, commit messages and the English
README stay in English.

## Commands

```bash
npm run check        # syntax check of the card
npm test             # unit tests (node:test, no dependencies, Node 20+); CI runs them with TZ=UTC
node --test --test-name-pattern="discovery" tests/card.test.mjs   # a single unit test, by name
npm install && npx playwright install chromium   # once, for the two commands below
npm run test:e2e     # browser tests with a simulated Home Assistant (a few seconds)
npm run screenshots  # regenerates images/preview.png and images/paused-light-it.png with demo data
```

`CHROME_PATH=/path/to/chrome` makes the two Playwright commands use an installed browser instead of the one
downloaded by `npx playwright install`.

The unit tests reach the card's functions only through the `globalThis.__api` list built at the top of
`tests/card.test.mjs`: add a new top-level function there before testing it. `tests/e2e.mjs` is a plain
sequential script (one shared page, plain `assert`), not a test runner, so it cannot run one case alone.

ASCII check (also in CI): `grep -nP '[^\x00-\x7F]' dist/prusalink-printer-card.js` must print nothing.

Slash commands: `/publish` (first publication on GitHub, release, HACS default store) and
`/release X.Y.Z` (later versions). Maintainer notes: `PUBLISHING.md`.

## Layout

| Path | Content |
| --- | --- |
| `dist/prusalink-printer-card.js` | The whole card: one dependency-free file, no build step. HACS serves it as is |
| `tests/card.test.mjs` | Unit tests: the card runs in a `vm` sandbox, top-level functions are tested directly |
| `tests/e2e.mjs` | Playwright tests with stub `ha-card` / `ha-icon` / `ha-form` and a mocked `hass` |
| `scripts/screenshots.cjs` | Builds the README images from a fake printer |
| `scripts/demo/` | Camera frame (empty print chamber, no people or metadata) and job preview thumbnail used by the screenshots |
| `examples/` | `minimal.yaml`, `full.yaml` |
| `README.md`, `README.it.md` | English and Italian documentation: keep them aligned |
| `hacs.json`, `.github/workflows/` | HACS metadata, validation (HACS action + tests) and release workflows |

## Architecture of the card file

In order: constants and defaults (`PPC_DEFAULTS`), the entity map `PPC_ENTITIES`, printer states
`PPC_STATES`, dictionary `PPC_I18N` (`en`, `it`), formatting helpers, discovery (`ppcFindDevice`,
`ppcResolve`), chart helpers, CSS, the card class `PrusaLinkPrinterCard`, the editor
`PrusaLinkPrinterCardEditor`, registration (`customElements.define`, `window.customCards`).

- **Discovery**: `hass.entities` (entity registry display entries) is filtered by `platform: prusalink`
  and the printer's `device_id`; every entity is matched by its **translation key**, which does not change
  with the language or when the user renames the entity id. Keys are listed in `PPC_ENTITIES`
  (`option: [domain, translation_key]`) and come from `homeassistant/components/prusalink/*.py`.
  The printer is `device`, else the device of `status_entity`, else the first PrusaLink printer in
  entity-id order. A `<key>_entity` option always wins. The live camera and the energy sensor are not part
  of PrusaLink and are never guessed.
- **Updates**: `set hass` runs at every state change. The grid and the action bar are rebuilt only when a
  signature of their content changes (`_gridSig`, `_actSig`); clicks are delegated from the shadow root.
  Rebuilding buttons on every update would destroy them between mousedown and mouseup and lose the click.
- **Buttons**: a `button` entity is `unknown` until pressed for the first time and is still pressable:
  only `unavailable` (or a missing entity) disables it (`ppcButtonOk`).
- **Media**: the live camera image is refreshed every 5 s through its `entity_picture`; the job preview is
  shown only in `printing`, `paused` and `attention`.
- **Charts**: REST history `history/period` with `minimal_response&no_attributes`, refreshed every minute.
- **Rotating fan icons**: `ha-icon` is inline; keep `display:block`, `line-height:0` and
  `transform-origin:50% 50%` or the icon wobbles instead of spinning.

## Rules

1. `dist/prusalink-printer-card.js` is ASCII only. Write non-ASCII characters as `\uXXXX` escapes and run
   the ASCII check after every edit: some tools silently turn escapes into real characters.
2. Every user-visible string goes into `PPC_I18N`, in **both** `en` and `it`, with the same placeholders
   (`{name}`). Unit tests fail otherwise, including missing editor labels (`ed_<option>`).
3. Plain JavaScript custom elements, no Lit, no imports, no bundler, no runtime dependencies.
4. Values coming from Home Assistant are inserted with `textContent` or escaped with `ppcEsc()`.
5. Never put personal data in the repository: no names, e-mails, locations, time zones, real entity ids,
   printer nicknames or details of a specific Home Assistant instance. Images use demo data only
   (`npm run screenshots`). Copyright holder: "The prusalink-printer-card contributors".
6. Until `/publish` runs, the repository owner is the placeholder `GITHUB_USER`. Do not hardcode another
   owner; `/publish` replaces it everywhere except in `PUBLISHING.md`, `CLAUDE.md` and `.claude/`.
7. Version lives in three places: `PPC_VERSION` in the card, `version` in `package.json`, `CHANGELOG.md`.
   The release workflow fails if the tag `vX.Y.Z` does not match.
8. User-facing changes: update `CHANGELOG.md` (section `Unreleased`) and both READMEs; regenerate the
   images when the look of the card changes.
9. Prefer Home Assistant public APIs; fail gracefully and keep the card usable when something is missing.

## Trying it on a Home Assistant instance

Copy `dist/prusalink-printer-card.js` to `/config/www/` and add the resource
`/local/prusalink-printer-card.js?v=N` (type JavaScript module), bumping `N` to bypass caches; or add the
GitHub repository to HACS as a custom repository of type Dashboard. Remove other copies of the resource:
the console warns about duplicates.
