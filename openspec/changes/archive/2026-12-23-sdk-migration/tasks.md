## 0. Before implementing (Matic)

- [x] 0.1 Go-ahead on this proposal (2026-12-23: "Yes, implement", release path D4 as recommended; secrets, SDK 2.12 on main and recents detail as proposed)

## 1. SDK and OpenSpec gate

- [x] 1.1 Add `@lutrik/sdk` as `file:../../LutrikAppCentre/packages/sdk`; `preserveSymlinks` in tsconfig(s) and `scripts/build-electron.mjs`
- [x] 1.2 `check:openspec` → `lutrik-openspec`; `"lutrik": { "openspec": "required" }`; prefix every `dist:*` with `npm run check:openspec && `
- [x] 1.3 `npm run check:openspec` says OK in the worktree (temporary junction, not committed)

## 2. Manifest and App Centre glue (desktop main)

- [x] 2.1 `src/plugin/manifest.ts`: id `jeziky`, apiVersion 2, version from package.json, accent, action `open-course`, recents kind `courses`; unit test with `validateManifest`
- [x] 2.2 `electron/appCentre.ts`: heartbeat on start / `stoppedAt` on quit, control pipe (ping, before-update → `hub.flush()` then quit, action), launch args on first and second instance; errors only logged
- [x] 2.3 Recents store (`courses`): add/move to top, max 10, validate items, republish on start; unit tests with `LUTRIK_HOME` in a temp folder
- [x] 2.4 Wire into `electron/main.ts` without touching the hub, migration or permission rules

## 3. Renderer bridge

- [x] 3.1 Preload: `sessionDone(...)` and `onOpenCourse(cb)` on `window.jezikDesktop`; typed in `src/platform`
- [x] 3.2 After a finished session on desktop, send title (course name in UI language, via i18n) and detail (person's name)
- [x] 3.3 `open-course` opens that person's course; unknown ids → normal start; `setReportContext` unchanged
- [x] 3.4 Item titles from pack language names in the person's UI language (as Home shows them); the kind title "Recent courses" is App Centre manifest metadata (English, like every Lutrik app). Tests for the bridge logic
- [x] 3.5 Check with `npm run dev`: start screen loads with no console errors at 375 px (dark) and desktop width; no visible change (the bridge is desktop-only)

## 4. Workflows

- [x] 4.1 `build.yml`: every job checks out the app to `work/Jezik/Source` and lutrikappcentre to `work/LutrikAppCentre` (token) before `npm ci`; artifacts still kept 1 day
- [x] 4.2 `release.yml` (`jeziky-v*`): meta → build win + linux (version check, OpenSpec check, collect) → publish (SHA256SUMS + signature, release in lutrik-releases, catalogue), scripts from lutrikappcentre, icon `public/icon-256.png`
- [x] 4.3 Test run by `workflow_dispatch` with publishing off (no release), after Matic set the secrets: Release (App Centre) and Build Jeziky green (macOS queued, cancelled)

## 5. Docs and checks

- [x] 5.1 README (SDK link, private SDK needed to build), CLAUDE.md (commands, the two release paths)
- [x] 5.2 Report `docs/reports/jeziky-sdk-migration-2026-12-23.md`
- [x] 5.3 `npm run typecheck`, `npm test`, `npx openspec validate --all --strict`, `npm run check:openspec`
- [x] 5.4 PR mjd-pro/jeziky#6; archived on Matic's go-ahead (2026-12-23)
