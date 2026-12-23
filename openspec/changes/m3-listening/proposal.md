## Why

Listening is practised only word by word (the speaker button on a card). Matic wants real listening exercises: hear a
sentence, then pick its meaning, write what you heard, or answer a question (BUGS.md F-001). Drawn on the
"Jeziky 0.2 redesign" canvas (Listen, ListenDark).

## What Changes

- A new daily-practice step "Poslech" after grammar: four sentences, each played by the device voice (normal or
  slow, as often as needed). Two modes, switchable on the step as drawn: **Diktát** (write what you hear, then a
  word-by-word check that tells typos apart from wrong or missing words, then the translation) and **Porozumění**
  (pick the meaning from four).
- The sentences are the courses' own example sentences, only from words the learner has already met, so no new
  content is written. Sentences heard in the last week are not repeated.
- Readings get "Listen first": the text and glossary stay hidden while the reading is played, so the questions are
  answered by ear; the text can be shown at any time. Works in the daily practice and the Library.
- Without a voice for the course language the step says so (with the existing voice instructions) and can be
  skipped.

## Impact

- New spec: listening.
- Code: src/core/listening.ts (new: choosing sentences, building options, word check), engine (plan, time estimate),
  types (`ActKind` 'listening'), src/ui (Listening.tsx new, Session, Reading), i18n, CSS.
