## Why

The "Jeziky 0.2 redesign" canvas (direction B, chosen by Matic) was only partly built in M1–M4: the colour-scheme
colours, the frosted bars and the listening step are in the app, but its look is not. The app still has the old
cold blue-grey surfaces, solid white panels and the 0.1 Home. Matic wants the app to look like the canvas.

No `../BUGS.md` IDs (F-004 bars and the colour schemes were done earlier; this finishes the canvas).

## What Changes

- **Base colours from the canvas:** warm paper (light) and Field charcoal (dark) instead of blue-grey.
- **Glow:** the colour scheme glows behind the top of every screen and fades into the background. Home has a tall
  glow; session screens, Settings and the rest have a shorter, calmer one. Text on the glow is white; the top bar turns
  frosted only once the page scrolls.
- **Frosted glass cards** instead of solid white panels; primary buttons use the scheme gradient.
- **Home (direction B):** avatar, name, course and a Sync pill; a greeting with today's date in white; a glass
  streak card with the warm flame, best streak, the weekly goal and the week's days (done = green with a white
  check, rest day dashed, today ringed); a white "Start daily practice · about N min" button; a "Today's plan" list of
  the day's steps with icons; tip of the day and progress by level as glass cards. From 980 px: two columns (plan
  left; streak, tip and progress right), as on the canvas board "Today · desktop".
- **Session screens:** one header on the glow with a round close button, a progress bar, "step / steps", and step
  chips (done = green with a check, current = white). Rating buttons as on the canvas (Good filled with the scheme).
- **Settings:** the colour scheme is picked from cards with a large swatch, name and a short description.
- The greeting has no name: a correct Czech vocative can't be made reliably from any name (content rules).

## Capabilities

### New Capabilities

- `look`: the app's visual design (base colours, glow, glass cards, Home layout, session header).

### Modified Capabilities

- `navigation`: the sticky top bar is transparent on the glow until the page scrolls.
- `people-and-settings`: the colour-scheme picker shows cards with swatches.

## Out of scope

- New content, new features, behaviour of sessions, sync or progress.
- The Lutrik SDK UI kit (`tokens.css`, `ui.css`, icon sets): the canvas is Jeziky's own design.
- The android-lite fallback shell's native status-bar colours.

## Impact

- `src/styles/app.css`, `src/ui/App.tsx`, `Home.tsx`, `Session.tsx`, `Settings.tsx`, `src/core/schemes.ts`
  (canvas swatches), `src/i18n` (greeting, "Today's plan", scheme descriptions; cs, sl, en), tests.
- Same screens on Android and desktop.
