## Why

Work done in the Library is lost (BUGS.md B-002): grammar drills, readings and speaking tasks can be done there, but
nothing is recorded, nothing is marked as done, and a written speaking answer disappears when the screen closes. The
same tasks in the daily practice are recorded. Also, the Slovenian interface still shows five texts in English
(L-001, the orange cells in `Lokalizacija-Jeziky.xlsx`).

## What Changes

- Finishing a grammar drill set, a reading or a speaking task in the Library records it exactly like the daily
  practice does, so it counts in progress, statistics and the streak day, syncs, and the daily plan does not hand
  the same reading or speaking task out again.
- Finished tasks are marked in the unit, and the unit list shows tasks done next to words seen.
- A speaking task keeps the written answer: saved with the finished task (and synced), and as an unsent draft on
  the device until then. The daily practice saves it the same way.
- Slovenian texts for `voiceOk`, `voiceMissing`, `aboutText`, `backupMobileHint`, `resMinutes`. The spreadsheet had
  no other corrections filled in.

## Impact

- Specs: library (Browse units modified; two requirements added).
- Code: src/core/types.ts (`ActEv.text`), src/core/engine.ts, src/ui/Library.tsx, Speaking.tsx, Session.tsx,
  src/i18n. Old devices ignore the new optional `text` field.
