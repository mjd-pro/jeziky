# Jeziky

@AGENTS.md

## Commands that work on Matic's PC (Windows 11, Node 24)

Checked 2026-12-23:

- `npm install`
- `npm run typecheck`
- `npm test` (vitest)
- `npm run check:openspec` (until the SDK migration: `openspec validate --all --strict`; after it: `lutrik-openspec`)

To be checked in M0 and recorded here:

- `npm run dev`, `npm run desktop`, `npm run dist:win`
- Android (Capacitor + Gradle): JDK is Android Studio's `C:\Program Files\Android\Android Studio\jbr`
  (set `JAVA_HOME`), SDK in `%LOCALAPPDATA%\Android\Sdk` (platform 37, build-tools 36). `npm run android:apk`;
  Gradle with `--console=plain -q`.

Keep output small: pipe through `tail`, grep for `error`/`FAILED`.
