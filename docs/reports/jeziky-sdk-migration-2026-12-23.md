# Jeziky – move onto @lutrik/sdk 2.12 (2026-12-23)

OpenSpec change: `sdk-migration` (new capability `app-centre`). Branch `claude/objective-cartwright-c58ea9`.
Archived on Matic's go-ahead (`openspec/changes/archive/2026-12-23-sdk-migration`, new main spec `app-centre`).
**Not merged, nothing released.**

## Done

- **OpenSpec gate through the SDK:** `npm run check:openspec` = `lutrik-openspec`, `"lutrik": { "openspec": "required" }`,
  every `dist:*` runs the check first. Output: `OpenSpec: Jeziky OK (12 specs, strict validation passed)`.
- **SDK link:** `@lutrik/sdk` = `file:../../LutrikAppCentre/packages/sdk` (devDependency, bundled into `main.cjs` by
  esbuild; `preserveSymlinks` in both tsconfigs and esbuild). The renderer and Android never import it: SDK types are
  only checked by `tsconfig.node.json` (`src/plugin`, `tests/app-centre.test.ts`; it now also has the DOM lib because
  the SDK contract mentions `HTMLElement`).
- **Manifest** `src/plugin/manifest.ts`: id `jeziky`, apiVersion 2, version from `package.json`, accent `#6a4fb8`
  (from the registry), action `open-course`, recents kind `courses` ("Recent courses"). Passes `validateManifest`.
- **App Centre glue** `electron/appCentre.ts` (SDK shared pieces, not `runStandalone`, design D1):
  heartbeat `installed/jeziky.json` on start and `stoppedAt` on quit; control pipe (ping, before-update → hub data
  saved → agree → quit, action); `--lutrik-action=jeziky/open-course` at first and second launch; foreign actions →
  `not-installed`. Every failure is only logged.
- **Recent courses:** after a finished desktop session the renderer sends title (`source → target · level` from the
  pack's language names in the person's UI language, as Home shows it) and detail (person's name). Newest first, once
  each, at most 10, republished on start. Opening one switches to that person and course; unknown ids are ignored.
  New IPC channels are prefixed `jeziky:`; the existing `hub:*` / `app:*` stay.
- **Workflows:** `build.yml` jobs check out the app at `work/Jezik/Source` and lutrikappcentre at `work/LutrikAppCentre`
  (token `LUTRIK_RELEASES_TOKEN`, ref = repo variable `LUTRIK_SDK_REF` or `main`), Node 24. `release.yml` (`jeziky-v*`)
  now carries the jobs of `release-app.yml` itself (Windows + Linux, version check, OpenSpec check, collect, sign,
  publish, catalogue) – a public repo cannot call a private repo's reusable workflow. Manual runs build without
  publishing.
- README and CLAUDE.md: SDK link, worktree junction, both release paths.

## Checks

- `npm run typecheck` ✓ · `npm test` ✓ 13 files, 64 tests (new: `app-centre.test.ts` 10, `recent.test.ts` 2) ·
  `npx openspec validate --all --strict` ✓ 13 items · `npm run check:openspec` ✓.
- **Real app (Electron, dev build, `LUTRIK_HOME` in a temp folder)**: heartbeat written (kind `dev`, control pipe
  `\\.\pipe\lutrik-jeziky-<user>`); over the pipe: ping → `{ ok, id: jeziky, version: 0.2.0, pid }`, open-course →
  ok, `other/x` → `not-installed`, before-update → `{ ok: true }`, the app saved and quit, `stoppedAt` written.
- `npm run dev`: start screen loads without console errors (375 px, dark).
- **GitHub Actions on the PR branch** (secrets set by Matic):
  - "Release (App Centre)" by hand, version 0.2.0, publishing off: green. OpenSpec check `OK (12 specs)`, installers
    collected as `Jeziky-0.2.0-Setup.exe`, `-portable.exe`, `-linux-x86_64.rpm`, `-linux-x86_64.AppImage`
    (kept 1 day). The first try failed on a bug (`$prefix0.2.0`), fixed with `${prefix}`.
  - "Build Jeziky": Android, Windows, Linux green; macOS queued as always and cancelled.

## Done with Matic afterwards

- SDK 2.12 merged into lutrikappcentre main (mjd-pro/lutrikappcentre#1); the repo variable `LUTRIK_SDK_REF` was removed,
  so CI uses `main`.
- Registry entry fixed: name Jeziky, executable `jeziky`, 0.2.0, `open-course` action and "Recent courses"
  (mjd-pro/lutrikappcentre#2, **open**).
- Secrets `LUTRIK_RELEASES_TOKEN` (new fine-grained token `jeziky-releases`) and `LUTRIK_SIGNING_KEY` in the jeziky repo.

## Still open

1. Merge jeziky#6 and lutrikappcentre#2.
2. The first real App Centre release: bump the version, then push `vX.Y.Z` (GitHub draft + APK) and an annotated
   `jeziky-vX.Y.Z` (App Centre) on the same commit.
3. Public clones of jeziky can no longer `npm install` without access to lutrikappcentre (README says so).
