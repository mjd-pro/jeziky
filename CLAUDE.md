# Jeziky

@AGENTS.md

## Commands that work on Matic's PC (Windows 11, Node 24)

Checked 2026-12-23:

- `npm install`
- `npm run typecheck`
- `npm test` (vitest)
- `npm run check:openspec` (until the SDK migration: `openspec validate --all --strict`; after it: `lutrik-openspec`)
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
