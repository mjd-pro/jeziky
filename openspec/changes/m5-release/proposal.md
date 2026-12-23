## Why

Jeziky 0.2.0 needs a first public release that Kaja can install and that Obtainium can keep up to date: a Windows
installer and portable app, a signed APK, macOS DMGs, checksums and a Slovenian release note. The macOS build never
got a machine on GitHub so far.

## What Changes

- **Signed APK:** the Capacitor app is built as a release APK, signed with Jeziky's own key (made once, kept as
  GitHub secrets, never committed). Without the secrets the build still makes the debug APK.
- **One workflow, tag-driven:** pushing a `v*` tag builds Windows (installer + portable), Android, Linux (rpm +
  AppImage) and macOS (Intel + Apple Silicon DMG), writes `SHA256SUMS` and creates a **draft** GitHub release with
  the Slovenian note. Matic publishes it.
- **macOS:** runs on an explicit runner label instead of `macos-latest`, and adds its DMGs and their checksums to
  the draft when it finishes, so a slow macOS queue doesn't hold up the rest.
- **Release note:** `docs/release-notes/v0.2.0.sl.md`.

## Impact

- No behaviour change in the app (`skip_specs`).
- Files: `.github/workflows/build.yml`, `android/app/build.gradle`, `docs/release-notes/`, `CLAUDE.md`, `../BUGS.md`.
