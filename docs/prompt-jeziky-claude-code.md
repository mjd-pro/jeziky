# Prompt: continue building Jeziky (paste into Claude Code, started in `LUTRIK\Software\Jezik\Source` on Matic's PC)

You are continuing **Jeziky** (formerly "Jezik"), a daily language-practice app by Matic Jelovčan (Lutrik / MJD).
The first user is his wife Kaja, a Czech native speaker learning Slovenian. Later Matic wants Polish and Czech courses for himself.
The app is **not Duolingo**: about 15 minutes of real practice a day, with only light gamification.

Version 0.1.0 works and is installed (Windows portable + Android APK). Your job is **version 0.2**.
Fix the bugs and add the features in `BUGS.md`, milestone by milestone, and stop after each milestone so Matic can check it.

## Read first (once)
1. **`..\BUGS.md`**: Matic's bug and feature list (in Slovenian; B = bug, F = feature, L = localisation).
   It is the source of truth for this version. Matic may have added entries since this prompt was written, so read the whole file.
   When an item is done, move it to "Rešeno" with the version and a one-line note.
2. **`..\Lokalizacija-Jeziky.xlsx`**: correction workbook. Apply everything written in the **yellow columns**:
   - **UI** sheet → `src/i18n/index.ts`.
   - **Vsebina CS-SL** → `src/packs/cs-sl/units/*.json`, matched by the item `ID`.
   - **Lekcije in slovnica** → unit, grammar and reading titles.

   Four Slovenian UI strings are missing (orange cells); translate them.
   Report every applied correction in the milestone report. If a yellow cell is ambiguous, ask; don't guess.
3. **`README.md`, `docs/CONTENT-SPEC.md`** in this folder. They cover the architecture, the build commands and the content format.
4. **Project notes** (claude.ai project "M - Tools - Apps", if you can reach it):
   - `claude/jezik-language-app-v0.1.md`: the full state of v0.1 and the backlog.
   - `claude/lutrik-app-centre-groundwork.md`: Lutrik SDK, accents, App Centre.

   If you can't reach them, everything you need is summarised below.

## What exists (v0.1.0, all in this folder)
- **Stack:**
  - React 19 + Vite + TypeScript.
  - Electron 44 for Windows/macOS (`electron/`).
  - Android in two forms:
    - `android-lite/`: a tiny framework-only WebView shell in Java. It was used for the shipped APK and is built by `scripts/build-apk-lite.sh` with Ubuntu SDK packages.
    - `android/`: a Capacitor 8 project, for Android Studio / Gradle.
- **Data:**
  - IndexedDB, through `src/core/store.ts`.
  - Events are append-only and merged as a union (reviews, drills, activities, flags).
  - Docs (people, courses) are last-write-wins.
  - FSRS scheduling (ts-fsrs, no fuzz) is replayed deterministically from the review log (`src/core/engine.ts`).
- **Wi-Fi sync:**
  - The desktop app runs a LAN hub on port 47821 (`electron/hubServer.ts`, `src/sync/*`).
  - Pairing is by QR code (`jezik://pair?...`) or by address + an 8-character code.
  - A headless hub runs with `npm run hub`.
- **Content:**
  - `src/packs/cs-sl/`: 20 units (A1–A2) with 788 items, 40 grammar topics / 315 drills, 40 readings and 60 speaking prompts.
  - `resources.json` holds 50 checked outside resources (the "tip of the day").
- **UI:**
  - Languages cs/sl/en, chosen per person.
  - Light/dark/system themes.
  - Streak with an automatic rest day, weekly goal, CEFR progress bars.
- **Already in the source, not yet released (F-006):** the "Prijavi napako po e-pošti" footer link.
  - It opens `mailto:matic@mjd.si` with the location in the app (`src/core/report.ts`, `ReportFooter`).
  - Screens report where the user is with `setReportContext`. Every new screen or step you add must do the same.
- **Tests:** `npm test` (vitest, 15 tests); `npm run typecheck`.

## Fixed decisions (don't reopen without asking)
- **Name and IDs:**
  - The name is **Jeziky** everywhere: window title, Android label, installer and file names, logo text.
  - The new app ID is **`si.lutrik.jeziky`** for Electron, Capacitor and android-lite. It must never change again after this.
  - The storage, protocol and window names (`jezik.local`, `jezikDesktop`, `JezikAndroid`, `jezik://pair`, `jezik-hub.json`) may stay as they are internally. Renaming them is optional and must not break anything.
- **Don't lose Kaja's progress when the ID changes:**
  - **Desktop:** at the first start of Jeziky, if the old Electron userData folder (`…\AppData\Roaming\Jezik` or the macOS equivalent) exists and the new one is empty, copy its contents across, including IndexedDB, `jezik-hub.json` and `.bak`. Keep the old folder.
  - **Android:** a new package ID means a new app with empty storage. The rescue is sync: the phone pulls everything back from the desktop hub after pairing.
  - Write a short note (Slovenian) for the release: "first sync the phone with the computer, then install the new app, then pair again". Also test that path yourself (two clients + hub).
  - Ask Matic whether the Android keystore stays `android-lite/jezik.keystore` (default: yes, same key).
- **Icon and logo:**
  - Use Matic's **Otter icon set** (`..\Otter Jezik Icon Set\otter-language-*.png`, 16 … 1024 + master) and **`..\Logo.pdf`** ("Jeziky" + "a Lutrik software by MJD", light and dark variants).
  - Don't redraw them. Generate `.ico`, `.icns`, the Android mipmaps / adaptive icon and the splash from them (adapt `scripts/make-icons.mjs`). Put the logo in the app header and the new bottom bar.
  - `..\Logo-Jeziky.pdf` is a duplicate of `Logo.pdf`; ignore it.
- **Accent colour:** the reserved Lutrik language accent is a **violet → rose duotone**: `#6a4fb8` → `#c04a7a`; on dark `#bbaefc`, on light `#5f43ab`.
  - Use it for primary buttons, the selected nav item and progress highlights.
  - Keep the blue → teal of the otter icon for the logo area.
  - Text contrast must be ≥ 4.5 : 1 in both themes.
- **Bottom bar (F-004):**
  - A fixed bottom bar with frosted glass (`backdrop-filter: blur()` with a solid fallback) and safe-area padding.
  - It holds the Jeziky logo mark and the main navigation: Today · Library · Stats · Sync · Settings.
  - Content scrolls underneath it and must not end up hidden behind it (add bottom padding).
  - The top bar becomes sticky and blurred in the same way.
  - The report-a-bug link moves to the end of the scroll content, above the bar.
- **Themes (B-003):** "system" must follow the phone's dark mode on Android.
  - android-lite: switch to a DayNight-capable theme (`Theme.DeviceDefault.DayNight` or its equivalent), and/or pass the night mode through the bridge and re-apply on configuration change.
  - Status bar and navigation bar colours follow the theme.
  - Capacitor: check the same.
- **Library progress (B-002):** tasks done in the Library must count like those in the daily session, using the same `act` / `drill` events.
  - Reading answers, speaking self-ratings and grammar drills record their events.
  - A done badge shows on each unit and task.
  - Typed answers (speaking text, fill-ins in progress) are kept as a per-person, per-task draft and survive leaving the screen.
- **Listening exercises (F-001):** a new step type, used both in the daily session and in the Library.
  - **Dictation:** hear a sentence and type it, with the same tolerant checking as cards (háčky, one typo).
  - **Comprehension:** hear a sentence or a short dialogue and choose the meaning.
  - **Slow/normal replay.**
  - Audio comes from the device TTS (as now). Content comes from the existing `ex` example sentences and readings. Add listening items to the content spec, but don't write new course content without asking.
  - If no Slovenian voice is installed, hide the step and say how to install one.

## Needs a decision from Matic (ask in your first message, with defaults)
1. **B-001 speech transcription:** how should spoken answers be transcribed and checked?
   - **(a) Default:** Android's own speech recogniser (the bridge calls `SpeechRecognizer` with `sl-SI`). It may use Google's servers depending on the phone, and the app says so.
   - **(b)** Also a local Whisper model on desktop (whisper.cpp; bigger download, private).
   - **(c)** A cloud API with a key Matic holds.

   With any option: show the transcript, compare it word by word with the model answer and the "useful phrases", highlight what matches, what's missing and what's wrong, and keep the self-rating.
2. **B-004 Play Protect warning:** which signing / distribution route?
   - **Default:** register the free Google **"limited distribution"** developer account (up to 20 devices) for `si.lutrik.jeziky`. Matic does the sign-up; you prepare what it needs.
   - **Alternatives:** F-Droid, which needs a FOSS licence, a public repo and a Gradle build of `android/`; or Obtainium from GitHub releases.
3. **F-005 English:** is an English *course* wanted (e.g. sl → en)? The default is no: the English UI already exists, and this release just checks it.
4. **Lutrik SDK / App Centre:** stay a standalone app in v0.2 (default), with the accent and look matching the SDK? Or migrate onto `@lutrik/sdk` (Electron side) now?
5. **Android build route:** build `android/` (Capacitor) with Gradle if Android Studio / the SDK is installed on this PC (default), and keep `android-lite` as the fallback?

## Milestones (each ends with tests, a build, a short report and Matic's check)
- **M0 · Rename + identity:**
  - Jeziky name and IDs.
  - Userdata migration on desktop.
  - Otter icons and logo everywhere.
  - Accent colour.
  - Version 0.2.0.
  - A test of the migration code and of hub-based recovery for Android.
- **M1 · Layout + themes:** frosted bottom bar and sticky top bar (F-004), Android dark theme (B-003). Check 375 px, 768 px and 1280 px widths, both themes, and Android back-button behaviour.
- **M2 · Library progress (B-002)** and **localisation (L-001)** from the workbook.
- **M3 · Listening exercises (F-001).**
- **M4 · Speaking transcription (B-001)**, after Matic's decision.
- **M5 · Release:**
  - Windows installer + portable, Android APK, macOS DMG via `.github/workflows/build.yml` if Matic wants it.
  - `SHA256SUMS.txt`.
  - The signing route from B-004.
  - The Slovenian release note (what's new, how to update without losing progress).
  - Update `BUGS.md`.

## How to work
- **Builds:**
  - Web and desktop: `npm run build`, `npm run desktop`, `npm run dist:win`.
  - Android: Capacitor `npm run android:apk` (needs JDK 21 + Android SDK) or `scripts/build-apk-lite.sh` (Linux/WSL).
  - Record the exact commands that work on this PC in a short `CLAUDE.md` in M0.
- **Don't fake a build or a test.** If a tool (Android SDK, JDK, emulator, phone) is missing, say exactly what to install.
- **Keep output small:** no full build logs. Use `| tail`, grep for `error`/`FAILED`, and `--console=plain -q` for Gradle.
- **Tests:** add tests for every new piece of logic, for example the userdata migration, library progress events, draft persistence, the listening answer check and the transcript diff. Keep all existing tests green.
- **UI check:** check new screens in the browser (`npm run dev`) at phone width, in both themes.
- **Content:** Slovenian must be standard Slovenian and Czech must be natural Czech. Don't invent false friends. If unsure, ask Matic or leave it out.
- **Privacy:** no analytics, no cloud calls without telling the user in the UI. Recordings stay on the device unless option (b)/(c) of B-001 is chosen and the user starts it.
- **After each milestone:**
  - Write `docs/reports/jeziky-mN-YYYY-MM-DD.md`: what changed, test results, build hashes, what's next.
  - Update `BUGS.md`.
  - If you can reach the claude.ai project, update `claude/jezik-language-app-v0.1.md` (or create `claude/jeziky-v0.2.md`).
- **Language:** talk to Matic in Slovenian or English (he uses both). App texts go through `src/i18n`, never hard-coded.
