## 0. Before implementing (Matic)

- [ ] 0.1 Go-ahead on this proposal and the open questions in design.md (release path D4, secrets, SDK 2.12 on main, recents detail)

## 1. SDK and OpenSpec gate

- [ ] 1.1 Add `@lutrik/sdk` as `file:../../LutrikAppCentre/packages/sdk`; `preserveSymlinks` in tsconfig(s) and `scripts/build-electron.mjs`
- [ ] 1.2 `check:openspec` → `lutrik-openspec`; `"lutrik": { "openspec": "required" }`; prefix every `dist:*` with `npm run check:openspec && `
- [ ] 1.3 `npm run check:openspec` says OK in the worktree (temporary junction, not committed)

## 2. Manifest and App Centre glue (desktop main)

- [ ] 2.1 `src/plugin/manifest.ts`: id `jeziky`, apiVersion 2, version from package.json, accent, action `open-course`, recents kind `courses`; unit test with `validateManifest`
- [ ] 2.2 `electron/appCentre.ts`: heartbeat on start / `stoppedAt` on quit, control pipe (ping, before-update → `hub.flush()` then quit, action), launch args on first and second instance; errors only logged
- [ ] 2.3 Recents store (`courses`): add/move to top, max 10, validate items, republish on start; unit tests with `LUTRIK_HOME` in a temp folder
- [ ] 2.4 Wire into `electron/main.ts` without touching the hub, migration or permission rules

## 3. Renderer bridge

- [ ] 3.1 Preload: `sessionDone(...)` and `onOpenCourse(cb)` on `window.jezikDesktop`; typed in `src/platform`
- [ ] 3.2 After a finished session on desktop, send title (course name in UI language, via i18n) and detail (person's name)
- [ ] 3.3 `open-course` opens that person's course; unknown ids → normal start; `setReportContext` unchanged
- [ ] 3.4 i18n: recents kind title "Recent courses" in cs, sl, en; tests for the bridge logic
- [ ] 3.5 Check with `npm run dev` at 375 px and 1280 px, light and dark (no visible change expected)

## 4. Workflows

- [ ] 4.1 `build.yml`: every job checks out the app to `work/Jezik/Source` and lutrikappcentre to `work/LutrikAppCentre` (token) before `npm ci`; artifacts still kept 1 day
- [ ] 4.2 `release.yml` (`jeziky-v*`): meta → build win + linux (version check, OpenSpec check, collect) → publish (SHA256SUMS + signature, release in lutrik-releases, catalogue), scripts from lutrikappcentre, icon `public/icon-256.png`
- [ ] 4.3 Test run by `workflow_dispatch` with publishing off (no release), after Matic set the secrets

## 5. Docs and checks

- [ ] 5.1 README (SDK link, private SDK needed to build), CLAUDE.md (commands, the two release paths)
- [ ] 5.2 Report `docs/reports/jeziky-sdk-migration-2026-12-23.md`
- [ ] 5.3 `npm run typecheck`, `npm test`, `npx openspec validate --all --strict`, `npm run check:openspec`
- [ ] 5.4 PR; archive the change only after Matic's sign-off
