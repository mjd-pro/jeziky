## Why

The app becomes **Jeziky** before it is published (BUGS.md F-002, F-003). The package ID can never change after a
public release, so it changes now to `si.lutrik.jeziky`, together with the otter icon and logo and version 0.2.0.
Kaja's progress must survive: on the desktop by copying the old data folder, on Android (a new ID is a new app)
through hub sync.

## What Changes

- Name Jeziky everywhere a person sees it; ID `si.lutrik.jeziky` on every platform; version 0.2.0.
- Desktop: on first start, copy the old `Jezik` data folder into the new one if the new one is empty; keep the old one.
- Android: recovery through hub sync, explained in the Slovenian release note.
- Otter icons (Windows, macOS, Android, web) and the logo, from the provided files, not redrawn.
- Internal names stay (`jezik.local`, `jezikDesktop`, `JezikAndroid`, `jezik://pair`, `x-jezik-token`,
  `jezik-hub.json`, the `jezik` database and backup tag) so old devices and backups keep working.

## Impact

- New spec: app-identity.
- Code: package.json, capacitor/Gradle/android-lite, electron/main.ts (+ migration), UI strings, icons, workflows.
