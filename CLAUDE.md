# Jeziky

@AGENTS.md

## Commands that work on Matic's PC (Windows 11, Node 24)

Checked 2026-12-23:

- `npm install`
- `npm run typecheck`
- `npm test` (vitest)
- `npm run check:openspec` (`lutrik-openspec` from `@lutrik/sdk` 2.12; `dist:*` run it first)
- `@lutrik/sdk` is `file:../../LutrikAppCentre/packages/sdk`. In a git worktree (`.claude/worktrees/<name>`) that path
  doesn't resolve: make a junction `Jezik\Source\.claude\LutrikAppCentre` → `LUTRIK\Software\LutrikAppCentre`
  before `npm install` (not committed), and keep the layout path in `package.json` / `package-lock.json`.
- `npm run dev` (Vite on http://localhost:5173; `.claude/launch.json` starts it as "jeziky-dev")
- `npm run desktop` (builds, then opens Electron; on first start it copies `%APPDATA%\Jezik` into `%APPDATA%\Jeziky`)
- `npm run icons` (all icons from `build/otter-master.png`); `python scripts/make-logo.py` (logo PNGs from `..\Logo.pdf`,
  needs PyMuPDF)
- `node scripts/validate-pack.mjs [pack]`, `node scripts/dedupe-pack.mjs <pack> [--write]`

Do not work on this PC (2026-12-23):

- `npm run dist:win`: electron-builder fails with `EPERM … rename release\win-unpacked.tmp`, also from a normal
  terminal; Windows Defender keeps the freshly unpacked Electron files locked. Build on GitHub Actions
  ("Build Jeziky", windows job) or add a Defender exclusion for `release\` (Matic's decision).
- `npm run android:apk`: Android Studio's JBR is now Java 25, which Gradle 8.14.3 cannot run ("Unsupported class
  file major version 69"). Needs JDK 21 (e.g. Eclipse Temurin 21) as `JAVA_HOME`, or the GitHub Actions android job
  (Temurin 21). SDK in `%LOCALAPPDATA%\Android\Sdk` (platform 37, build-tools 36); `android/local.properties` points
  there (git-ignored). Gradle with `--console=plain -q`.
- `scripts/build-apk-lite.sh` (lite APK) needs `JEZIKY_KS_PASS`; it creates `android-lite/jeziky.keystore` on first use.
  Never commit keystores.

Keep output small: pipe through `tail`, grep for `error`/`FAILED`.

## Releases (from 0.2.0)

- Bump the version in `package.json` and `android/app/build.gradle` (`versionCode` +1, `versionName`), write
  `docs/release-notes/vX.Y.Z.sl.md`, push tag `vX.Y.Z`. "Build Jeziky" builds everything, writes `SHA256SUMS` and creates
  a **draft** release; Matic publishes it. Run the workflow by hand (no tag) for a test build without a release.
- The APK is signed with Jeziky's release key (alias `jeziky`, valid until 2054), kept outside the repo in
  `..\Signing\` and in the GitHub secrets `JEZIKY_KEYSTORE_B64` / `JEZIKY_KS_PASS`. Losing it means Obtainium and
  Android can't update installed apps; keep a backup off this PC.
- macOS builds are paused (Matic, 2026-12-24): the job runs only when the repo variable `JEZIKY_MACOS` is `true`.
  It never got a runner on this account (`macos-latest` and `macos-15` stayed queued); when it runs it adds DMGs to
  the draft by itself. Leave it off until Matic asks.
- App Centre path: annotated tag `jeziky-v<version>` (message = "What's new", `• ` lines) → `release.yml` builds Windows +
  Linux, signs `SHA256SUMS` with the Lutrik key and publishes to `mjd-pro/lutrik-releases` + catalogue. It can't
  `uses:` lutrikappcentre's `release-app.yml` (private repo, Jeziky is public), so its jobs are copied; keep them in step.
  Needs the secrets `LUTRIK_RELEASES_TOKEN` and `LUTRIK_SIGNING_KEY` in the jeziky repo. Test: run it by hand with
  publish off. Both workflows check out lutrikappcentre at the repo variable `LUTRIK_SDK_REF` (default `main`).
- Same version for both paths: push `vX.Y.Z` (GitHub draft + APK) and `jeziky-vX.Y.Z` (App Centre) on the same commit.
