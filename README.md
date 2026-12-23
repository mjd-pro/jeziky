# Jezik — daily language practice

Jezik is a language app for about 15 minutes of practice a day. It has a little gamification but not much.
The first course is **Czech → Slovenian, levels A1–A2**. Polish and Czech courses (for a Slovenian speaker) are
already in the course list, marked "coming soon".

It runs on **Android**, **Windows** and **macOS (Intel and Apple Silicon)**. Progress **syncs over your home Wi‑Fi**:
there is no cloud and no account.

## What a daily session looks like

1. **Words**: spaced repetition with FSRS, the same scheduler Anki uses. New words come with an example sentence and
   pronunciation. The app warns you about **false friends** (Slovenian *stol* = Czech *židle*, *miza* = *stůl*,
   *leto* = *rok*…). Each card is shown in one of three ways: recognising the word, typing it from the Czech
   meaning, or typing it after hearing it. Accents (háčky) are checked, and small typos are counted as "almost right".
2. **Grammar**: a short explanation in Czech that compares Slovenian with Czech (the dual, *je bil*, *bom delal*,
   *ali*, …), followed by 8 exercises: choose the answer, fill the gap, and put the words in order.
3. **Reading**: a short text set in Gorenjska, with a glossary, a translation you can show, and questions.
4. **Speaking**: a task with useful phrases. You can record yourself, then compare with a model answer read aloud.
5. **Tip of the day**: something to do outside the app (listening, video, reading, or speaking in real life). Every
   link was checked: RTV *Enostavno*, *Infodrom*, Val 202 podcasts, Gorenjski glas, the Radovljica library…

**Gamification:** a streak where one missed day per week is forgiven automatically as a "rest day", a weekly goal
(for example 5 of 7 days), and a progress bar for each CEFR level. There are no hearts, leagues or notifications.

The CEFR level (A1–C2) is chosen per person. B1–C2 can't be selected yet because there is no content for them.
Content can be added later without losing any progress.

## Sync over Wi‑Fi

* The **desktop app is the sync hub**. It listens on port `47821` on the local network.
* On the phone, open **Sync → Scan QR code** and point it at the code shown on the computer.
  You can also type the address and the pairing code (e.g. `ABCD-2345`) by hand.
* Sync runs when the app opens, every minute while it is open, and after each session.
* Several people, each with their own progress, can use the same devices.
* A second computer can connect to the first with **Sync → Connect to another computer**. Any device can then sync
  with either computer.
* **Windows:** the first time it starts, Windows asks for a firewall permission. Allow **Private networks**.
* **macOS:** allow "incoming connections" / "local network" when asked.
* **Headless hub** (optional, e.g. an always-on PC or a Raspberry Pi): `npm run hub` prints a QR code in the terminal.

How it works: every review is an event with a unique id that is never changed afterwards, so merging two devices
just combines their event lists. Settings (people and courses) use "last write wins". The hub keeps everything
in `jezik-hub.json` in the app's user-data folder (with a `.bak` copy).

## Build

Requires Node 22+ and the private Lutrik SDK: `@lutrik/sdk` is linked as `file:../../LutrikAppCentre/packages/sdk`,
so this folder must sit at `LUTRIK\Software\Jezik\Source` next to `LUTRIK\Software\LutrikAppCentre` (access to
`mjd-pro/lutrikappcentre` needed). Only the desktop main process uses the SDK (Lutrik App Centre: heartbeat, recent
courses, close for updates); the web build and Android don't.

```bash
npm install
npm run check:openspec # lutrik-openspec: the specs must pass before any dist:* build
npm run dev            # in a browser (no sync hub)
npm test               # unit and sync tests
npm run desktop        # build and start the Electron app
```

### Windows installer
A ready-to-run portable build is in `../Jezik-0.1.0-win-x64.zip`: unzip it and run `Jezik.exe`.
To build it yourself:
```bash
npm run dist:win       # → release/Jezik-Setup-0.1.0.exe and Jezik-0.1.0-portable.exe
```

### macOS (Intel + Apple Silicon)
Run this on a Mac:
```bash
npm run dist:mac       # → release/Jezik-0.1.0-x64.dmg and Jezik-0.1.0-arm64.dmg
```
The app is not signed. The first time, right-click Jezik.app → **Open**.

### Android APK (quick way, no Android Studio)
A ready-made APK is included as `../Jezik-0.1.0.apk`. To rebuild it on Linux/WSL (Ubuntu):
```bash
sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 openjdk-21-jdk-headless
./scripts/build-apk-lite.sh      # → release/Jezik-0.1.0.apk
```
This uses `android-lite/`: a small native shell (a plain Android WebView, with no Google/AndroidX libraries) that serves the
web app from `https://jezik.local/`. It provides Android text-to-speech, sync over the LAN, camera/microphone
permissions and the back button through `window.JezikAndroid`. It is signed with `android-lite/jezik.keystore`
(password `jezik-lite`). **Keep that file:** later updates must be signed with the same key, or Android refuses to install them over the old version.

### Android APK (Capacitor / Android Studio)
You need **Android Studio**, which brings JDK 21 and the Android SDK.
```bash
npm run android:sync   # copies the web build into android/
npm run android:open   # opens Android Studio → Run ▶ on your phone (USB debugging)
# or, without opening the IDE:
npm run android:apk    # → android/app/build/outputs/apk/debug/app-debug.apk
```
To install the APK, copy it to the phone and allow "install unknown apps" for your file manager.

### Without installing anything: GitHub Actions
Push the folder to a (private) GitHub repo, then go to **Actions → Build Jezik → Run workflow**. The APK, the
Windows .exe files and both macOS .dmg files appear as downloadable artifacts.

## Pronunciation (TTS)

Jezik uses the voices that are already installed on each device, so it works offline.
* **Android:** Settings → Text‑to‑speech → Google → install voice data for *Slovenščina*. If there is no
  Slovenian voice, the speaker buttons are hidden.
* **Windows:** Settings → Time & language → Speech → Add voices → Slovenian.
* **macOS:** System Settings → Accessibility → Spoken Content → System voice → Manage voices.

To check what was found, open **Settings → Voice → Test**.

## Content

* `src/packs/cs-sl/units/*.json` contains 20 units (10 × A1, 10 × A2): about 790 words and phrases, 40 grammar
  topics with 315 exercises, 40 texts and 60 speaking tasks.
* `src/packs/cs-sl/resources.json` contains 50 checked outside resources.
* The format is described in `docs/CONTENT-SPEC.md`. A new language pair is a new folder plus one entry in
  `src/packs/index.ts`.
* The content was written by Claude and then checked by a second review pass. **Native-speaker review is still
  recommended.** Anyone can tap **Report a mistake** on a card. Reported items are listed under Settings → Reported
  and can be copied out as a list.

## Project layout

```
src/core      engine (FSRS replay, session builder, streak), store, utils
src/sync      protocol, hub core, client (shared by app and hub)
src/ui        React screens
src/platform  Android / desktop / web differences (TTS, HTTP, IndexedDB)
src/plugin    Lutrik App Centre manifest (desktop main process only)
electron/     main process, LAN hub server, headless hub CLI, App Centre glue
android/      Capacitor project
build/        icons (generated from icon-source.svg with `npm run icons`)
```

App id: `si.lutrik.jeziky`. Lutrik App Centre id `jeziky` (`src/plugin/manifest.ts`, `electron/appCentre.ts`); App Centre
releases come from tags `jeziky-v*` (`.github/workflows/release.yml`), GitHub draft releases with the APK from tags `v*`.
