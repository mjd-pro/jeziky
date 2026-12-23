## Context

- Jeziky's repo `mjd-pro/jeziky` is **public** (GitHub releases feed Obtainium). `mjd-pro/lutrikappcentre` (SDK,
  reusable workflow `release-app.yml`, release scripts, signing public key) is **private**.
- `@lutrik/sdk` is not on npm: apps link it as `file:../../LutrikAppCentre/packages/sdk`, which works because both sit
  in `LUTRIK\Software` on Matic's PC and in `work/` in CI. Its `exports` point at TypeScript sources.
- SDK 2.12 (`lutrik-openspec`) is only on the unpushed branch `sdk-2.12-openspec` (079a1b4) of lutrikappcentre.
- Jeziky's Electron main is its own: the LAN hub (`hubServer`), the Jezik → Jeziky data copy, the microphone rule.
  The renderer is shared with the Capacitor Android app.

## Goals / Non-Goals

**Goals:** OpenSpec gate through the SDK; heartbeat, control pipe, recents and launch action like other Lutrik apps;
a working `jeziky-v*` release into lutrik-releases; "Build Jeziky" keeps working.

**Non-Goals:** the plugin host (`runStandalone`), embedded mode, SDK theme/tokens, any change on Android.

## Decisions

### D1 — Use the SDK's shared pieces, not `runStandalone`
`electron/appCentre.ts` uses `@lutrik/sdk/shared` (`detectInstall`, `writeHeartbeat`, `controlAddress`,
`startControlServer`, `parseLaunchArgs`, `RecentsStore`/`normalizeRecents`) and `@lutrik/sdk` (`validateManifest`).
`runStandalone` would replace the window, IPC and quit handling and expects the plugin layout
(`activate`/`mountStandalone`), which means moving the hub, the migration and the shared React app around for no
user-visible gain. Same files on disk, same protocol, so the App Centre can't tell the difference.
*Alternative:* full plugin migration — later, together with embedding.

### D2 — The SDK only in the desktop main process
The renderer reaches it through the existing preload (`window.jezikDesktop` gets `sessionDone(personId, courseId,
title, detail)` and `onOpenCourse(cb)`). Vite and Android never import the SDK, so the APK and the web build don't
change. esbuild bundles the SDK into `main.cjs`; `preserveSymlinks` in esbuild and tsconfig as in the other apps.

### D3 — Recents titles from i18n in the renderer
The renderer already knows the UI language and course names, so it sends the finished title and detail; the main
process only checks and stores them (`validateRecentItem`), so no UI text is hard-coded in `electron/`.
Payload `{ personId, courseId }` (ids only, ≤ 4 KB).

### D4 — Release workflow lives in the Jeziky repo (BLOCKER for the task as written)
GitHub lets a private repo share its reusable workflows only with **other private repos**, so
`uses: mjd-pro/lutrikappcentre/.github/workflows/release-app.yml@main` fails from the public `jeziky` repo whatever
`app-dir` says. (`app-dir: Jezik/Source` itself is right: the workflow puts the app at `work/Jezik/Source` next to
`work/LutrikAppCentre`, which is what the `file:` link needs.)
**Recommended:** `release.yml` copies the jobs of `release-app.yml` (meta → build win+linux → publish), checks out
lutrikappcentre with `LUTRIK_RELEASES_TOKEN` and runs its scripts from there (`collect.mjs`, `sign.mjs`,
`update-catalog.mjs`), so the logic stays in one place and only the job wiring is copied. The icon comes from
`public/icon-256.png`. macOS is left out (no runner; a queued job would block publishing forever).
*Alternatives:* (a) make `jeziky` private again — breaks Obtainium/GitHub releases; (b) make the reusable workflow
public (new public repo) — Matic's call about lutrikappcentre, larger.

### D5 — CI and other people's clones need the private SDK
`npm ci` fails without `../../LutrikAppCentre/packages/sdk`. Every job in `build.yml` and `release.yml` checks out
the app to `work/Jezik/Source` and lutrikappcentre to `work/LutrikAppCentre` (token secret). Workflow runs from forks
get no secrets and fail at that step; that is acceptable for a one-person repo. A public clone can no longer
`npm install` without access to lutrikappcentre — README says so.
*Alternative:* `optionalDependencies` + a stub when the SDK is missing — hides failures, rejected.

### D6 — The worktree layout
In a git worktree (`Jezik/Source/.claude/worktrees/<name>`) the relative `file:` link doesn't resolve. For local
checks the worktree installs with a temporary junction `..\..\LutrikAppCentre` next to it (not committed); the
committed `package.json` keeps the layout path.

## Risks / Trade-offs

- [SDK 2.12 not on lutrikappcentre main] → CI (`sdk-ref: main`) has no `lutrik-openspec` until Matic pushes/merges
  `sdk-2.12-openspec`; until then `build.yml` pins the branch as `ref`, switched back to `main` afterwards.
- [Secrets in a public repo] → used only on `push`/tag and `workflow_dispatch`, never on `pull_request`.
- [Two release paths] → `v*` = GitHub draft release with the APK (Obtainium); `jeziky-v*` = App Centre. CLAUDE.md
  says when to push which; both need the same version in `package.json`.
- [Personal data in recents] → only a first name and a course name, in the local shared Lutrik folder, read only by
  the local App Centre.

## Open Questions (for Matic)

1. D4: copy the release jobs into Jeziky's `release.yml` (recommended), or another option?
2. May I add `LUTRIK_RELEASES_TOKEN` / `LUTRIK_SIGNING_KEY` to the `jeziky` repo, or will you (`gh secret set`)?
3. Push and merge `sdk-2.12-openspec` in lutrikappcentre first, or pin the branch in CI meanwhile?
4. Recents: "Recent courses" with person's name as detail — OK, or course only?
