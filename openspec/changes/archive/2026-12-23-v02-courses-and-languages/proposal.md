## Why

Matic wants three courses usable from v0.2, A1–B1: Czech → Slovenian (cs-sl, Kaja's course, A1–A2 today),
Czech → English (cs-en) and English → Czech (en-cs). This replaces the earlier en→sl plan (F-005) for now. The
interface language must be a person's own choice in Settings and must not change which course they take. Matic
also asked for two more colour schemes, Sepia and Black & white.

BUGS.md: F-005 (more courses), L-001 (localisation, partly).

## What Changes

- New packs `cs-en` and `en-cs`, A1–A2 (20 units each), and B1 (10 units) for all three packs, following
  `docs/CURRICULUM.md`. Units are checked by `scripts/validate-pack.mjs`, also run in the test suite.
- Packs load generically from `src/packs/<id>/units/*.json`; each pack has its own voice test sentence.
- The false-friend line no longer says "Slovenian"; it works for any pair.
- Settings gets an "App language" choice (Czech, Slovenian, English) for the active person. Changing it never
  changes the person's courses or progress.
- Colour schemes: Vydra (default), Fialová, Les, Západ, Sépie, Černobílá. Recorded here; built with the redesign.

## Impact

- `src/packs/*`, `src/core/types.ts` (PackMeta.sample), `src/ui/Settings.tsx`, `src/i18n`, `scripts/`, `tests/`.
- No data migration: people already have `ui`; courses are keyed by their own id.
