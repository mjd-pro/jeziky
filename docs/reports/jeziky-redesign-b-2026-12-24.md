# Jeziky: canvas redesign (direction B), 0.3.0-beta.1 — 2026-12-24

OpenSpec change `redesign-b` (archived), new capability `look`, modified `navigation` (top bar) and
`people-and-settings` (scheme cards).

## What changed

- `src/styles/app.css`: canvas neutrals (light `#ebe8e2` paper, dark `#1f1e1c` Field charcoal), the scheme glow
  (`.glow`, `.glow.short`), glass cards (`.card` = canvas `.gcard`, `.ocard`), gradient primary buttons, canvas
  rating buttons, Home, session header and scheme-card styles.
- `src/ui/App.tsx`: one glow layer per screen (tall on Home), `data-scrolled` on `<html>` so the top bar is
  transparent with white text at the top and frosted once the page scrolls.
- `src/ui/Home.tsx`: direction-B Home (avatar header and Sync pill, greeting + date, streak card with week dots,
  white start button with minutes, "Danes te čaka" steps, tip, progress); two columns from 980 px.
- `src/ui/Session.tsx`: close button, progress bar, "n / m", step chips with "+N".
- `src/ui/Settings.tsx`: scheme cards with canvas swatches and descriptions, preview row.
- `src/core/home.ts` (+ `tests/home.test.ts`): greeting by hour, date label, step chips.
- `src/i18n`: greeting, "Today's plan", weekly-goal label, listening count, scheme descriptions (cs, sl, en).
- The greeting has no name: a reliable Czech vocative can't be generated from arbitrary names.
- `build.yml`: a tag with `-` (beta) makes the GitHub draft a prerelease.

## Checks

- `npm run typecheck` ok; `npm test` 14 files, 68 tests ok; `openspec validate --all --strict` ok;
  `check:openspec` ok.
- `npm run dev` at 375 px and 1280 px, light and dark: Home, Settings, a practice session; scrolled top bar; no
  console errors. Compared with the canvas boards Today, Today · desktop, Card and Settings.

## Not done / follow-ups

- Card, drill and listening bodies keep their 0.2 layout inside the new glass cards (only the header and rating
  buttons follow the canvas); the canvas word style (sans 34/700) and option buttons can follow in a later change.
- android-lite native status-bar colours still use the old background.
