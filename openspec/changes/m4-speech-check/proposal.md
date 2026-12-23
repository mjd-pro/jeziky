## Why

In a speaking task you can record yourself, but there is no transcript and no way to see whether what you said was
right (BUGS.md B-001). Matic chose Android's built-in speech recogniser for Slovenian, Czech and English.

## What Changes

- **Speak → text (Android):** a "Speak" button in speaking tasks transcribes what you say with the phone's speech
  recogniser and puts the text into the answer field, where it can be corrected. Partial results show while you
  speak. Works in the Capacitor app (plugin `@capacitor-community/speech-recognition` 8.0.0) and the lite APK (own
  bridge, `SpeechRecognizer`).
- **Before the first use** the app explains that the phone's recogniser (usually Google) may send the voice to Google
  unless offline speech for the language is installed, and asks once per device. It can be turned off in Settings.
  The app's own recordings still stay on the device.
- **Compare with the model answer** (all devices, spoken or typed): words that also appear in the model answer are
  marked, near misses get the model's spelling (e.g. "zivim → živim"), and the useful phrases show which were used.
  Speaking tasks are open, so words not in the model are not marked wrong.
- **Desktop:** no transcription (no recogniser without a cloud service); the comparison works on the typed answer,
  and the screen says so.

## Impact

- Specs: library (Speaking practice modified; comparison and speech-to-text added).
- Code: src/core/speakcheck.ts (new), src/platform (speech), src/ui/Speaking.tsx, Settings, i18n, types (Meta),
  android-lite MainActivity (speech bridge), package.json.
