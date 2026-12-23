# Jeziky – move onto @lutrik/sdk 2.12 (2026-12-23)

OpenSpec change: `sdk-migration` (new capability `app-centre`). Branch `claude/objective-cartwright-c58ea9`.
**Not archived, not merged, nothing released** – waiting for Matic's sign-off.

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
- Workflows: YAML parses; **not run on GitHub yet** (secrets missing, see below).

## Not done / needs Matic

1. **SDK 2.12 is not on lutrikappcentre `main`** (only the local, unpushed branch `sdk-2.12-openspec`). Until it is
   pushed: CI can't find `lutrik-openspec`. Push + merge it, or push the branch and set the repo variable
   `LUTRIK_SDK_REF=sdk-2.12-openspec` in jeziky.
2. **Secrets in the jeziky repo:** `LUTRIK_RELEASES_TOKEN` (also needed by "Build Jeziky" from now on – without it
   every build fails at the SDK checkout) and `LUTRIK_SIGNING_KEY` (only for publishing).
   `gh secret set LUTRIK_RELEASES_TOKEN --repo mjd-pro/jeziky` and
   `gh secret set LUTRIK_SIGNING_KEY --repo mjd-pro/jeziky < C:\Users\matic\.lutrik\signing\lutrik-signing-key.pem`.
   The token must include the jeziky repo's needs: read on lutrikappcentre, write on lutrik-releases.
3. Then a test run: Actions → "Release (App Centre)" → Run workflow, version 0.2.0, publish off; and "Build Jeziky".
4. **Registry entry** in `LutrikAppCentre/registry/apps.json` is stale (productName "Jezik", executableName "jezik",
   0.1.0, no `contributes.recents`): the App Centre needs the recents kind there to show "Recent courses". Separate PR
   in lutrikappcentre.
5. Public clones of jeziky can no longer `npm install` without access to lutrikappcentre (README says so).
6. Archive `sdk-migration` after sign-off: `npx openspec archive sdk-migration --yes`.
