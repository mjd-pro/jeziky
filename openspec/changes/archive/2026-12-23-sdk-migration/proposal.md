## Why

Jeziky 0.2.0 is out as a draft GitHub release, but the Lutrik App Centre still knows it only through the OS uninstall
entry: it can't see which version runs, can't close it for an update, and shows no recents. `@lutrik/sdk` 2.12 adds
the OpenSpec gate that Matic made mandatory, and Jeziky is its first opted-in app. This change moves Jeziky onto the
SDK so it releases through the App Centre path (`jeziky-v*` tags) and shows up there like the other Lutrik apps.

No `../BUGS.md` IDs: the move onto the SDK was planned as the step after M5 (it is not in BUGS.md).

## What Changes

- **OpenSpec gate:** `npm run check:openspec` runs `lutrik-openspec`; `package.json` gets
  `"lutrik": { "openspec": "required" }` and every `dist:*` script runs the check first.
- **SDK dependency:** `@lutrik/sdk` 2.12 as `file:../../LutrikAppCentre/packages/sdk`, like the other apps. Only the
  desktop main process uses it (bundled by esbuild into `main.cjs`); the React renderer and the Android app don't.
- **Installed heartbeat:** every desktop start writes `installed/jeziky.json` in the shared Lutrik folder (version,
  install kind, exe path, pid, control address), and a clean quit adds `stoppedAt`.
- **Control pipe:** while Jeziky runs, the App Centre can ping it, ask it to close for an update (Jeziky first saves
  hub data) and hand it a launch action.
- **Recents:** one kind, `courses` ("Recent courses"): after a practice session the desktop app remembers the
  person + course (title = course name in the app's UI language, detail = person's name; no paths), newest 10.
  Opening one from the App Centre starts Jeziky (or focuses it) on that person's course
  (action `jeziky/open-course`). On Android nothing changes.
- **Manifest:** a small `src/plugin/manifest.ts` (id `jeziky`, apiVersion 2, version from `package.json`, accent,
  `contributes.actions` + `contributes.recents`) that passes `validateManifest`.
- **App Centre release path:** `.github/workflows/release.yml` (tags `jeziky-v*`) builds Windows (Setup + portable)
  and Linux (rpm + AppImage), signs `SHA256SUMS` with the Lutrik key and publishes to `mjd-pro/lutrik-releases` +
  the catalogue. See design.md: the reusable workflow in the private `lutrikappcentre` repo **cannot be called from the
  public `jeziky` repo**, so the release steps move into Jeziky's own workflow.
- **"Build Jeziky" (`build.yml`)** keeps working with the SDK: each job also checks out `lutrikappcentre` next to the
  app (same folder layout as on Matic's PC) before `npm ci`.
- Docs: `README.md`, `CLAUDE.md` (commands, release paths), report in `docs/reports/`.

## Capabilities

### New Capabilities

- `app-centre`: how the desktop app shows itself to the Lutrik App Centre (heartbeat, control pipe, recents, launch
  actions) and how a `jeziky-v*` tag releases it there.

### Modified Capabilities

None. Sync, sessions, storage and the Android app behave as today.

## Out of scope

- The full plugin host (`runStandalone` / `mountStandalone`, embedded mode, SDK theme and tokens): Jeziky keeps its
  own Electron main (LAN hub, data migration, microphone rule). Embedding Jeziky in the App Centre is a later step.
- Renaming internal names (`hub:*` IPC channels, `jezik.local`, `jezik://pair`, `x-jezik-token`, `jezik-hub.json`).
- The APK in the App Centre catalogue (Android keeps updating through GitHub releases / Obtainium).
- macOS in the App Centre release (no macOS runner on this account so far).
- The `jeziky` entry in `LutrikAppCentre/registry/apps.json` (still says productName "Jezik", executable "jezik",
  0.1.0, no recents): it lives in the other repo; a separate small PR there, with Matic's OK.
- Releasing: no tag is pushed and nothing is published by this change.

## Impact

- `package.json`, `package-lock.json`, `tsconfig*.json`, `scripts/build-electron.mjs` (SDK link, `preserveSymlinks`).
- `electron/main.ts` (+ new `electron/appCentre.ts`), `electron/preload.ts`, `src/platform` (desktop bridge for
  "session finished" and "open course"), the app's routing to a course, `src/i18n` (recents kind title, cs/sl/en).
- `.github/workflows/build.yml`, `.github/workflows/release.yml`; new secret `LUTRIK_RELEASES_TOKEN` (and
  `LUTRIK_SIGNING_KEY` for publishing) in the `jeziky` repo — Matic sets them.
- Needs SDK 2.12 on `lutrikappcentre` main: it is still only on the unpushed branch `sdk-2.12-openspec` (079a1b4).
- Data: writes only to the shared Lutrik folder (`%APPDATA%\Lutrik\installed\`, `recents\`) and Jeziky's own data
  folder. Nothing leaves the computer; no analytics.
