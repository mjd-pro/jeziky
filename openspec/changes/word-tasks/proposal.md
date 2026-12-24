## Why

Learner feedback (`../BUGS.md` F-007): word practice should offer a list of possible answers, sometimes part of the
word, sometimes 4–6 options, sometimes typing, with difficulty following the learner's level but mixed. Today a young
word is only self-graded ("show answer" then Again…Easy), and the step to typing the whole word is abrupt.

## What Changes

- Two new card tasks: **choose** (pick the meaning of a target word, or the target word for a meaning, from 4 or 6
  options) and **fill** (the meaning plus the word with some letters hidden; the learner writes the word).
- The task follows how well the word is known (choose → fill → write/listen), shifted by the course level
  (A1–A2 stay longer on easier tasks, C1–C2 move on sooner; choice has 4 options at A1–A2, 6 from B1).
- About one card in four uses a neighbouring task, so a session never runs in a fixed order.
- Choose and fill are graded by the app; self-grading stays only where no task can be built (too few options).
- Wrong options come from the same pack (same kind and part of speech, nearby units). No new course content.
- Review events record the new modes `choose` and `fill`; old `recog` events stay valid.

## Capabilities

### New Capabilities

### Modified Capabilities
- `word-cards`: "Card mode follows maturity" is replaced by a level-aware, mixed task choice; new requirements for
  choice options and partly shown words.

## Impact

`src/core/types.ts` (ReviewMode), new `src/core/wordtask.ts`, `src/ui/Cards.tsx`, `src/i18n`, `src/styles/app.css`,
tests. Older app versions receiving `choose`/`fill` events through sync still replay them (FSRS ignores the mode).

Added on Matic's request: a short sound for a right answer and a different one for a wrong answer (word cards and
grammar exercises), generated with Web Audio, with an on/off switch in Settings (per device, on by default).

Found while testing: the grammar line on the question side listed the word forms (e.g. "pivo, piva"), which gave the
answer away in writing tasks. Forms are now shown only with the answer.
