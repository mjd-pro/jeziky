## Context

`chooseMode` (engine.ts) picks intro / recog / produce / listen from FSRS state and stability only. The course level
(`course.level`) is not used for cards.

## Decisions

**Task tier.** Tier 0 = choose, 1 = fill, 2 = write (produce, or listen when a voice exists, as today about one in
three). Base tier from stability `s`: not in Review or `s < 3·f` → 0; `s < 15·f` → 1; else 2. Level factor `f`:
A1–A2 2, B1–B2 1, C1–C2 0.6.

**Mixing.** `hash(itemId:reviews) % 4 === 0` moves the tier by one: up when the item is in Review, otherwise down
(clamped). Deterministic, so a card does not change task when the screen re-renders, and the same on every device.

**Choose.** Direction from a hash bit: target→meaning or meaning→target. Options: 4 at A1–A2, 6 from B1. Distractors
from pack items of the same kind (word/phrase), preferring the same part of speech, then the same unit, then units
within one level; excluded when their text (normalised, with alternatives) collides with an accepted answer of the
item. Fewer than 2 distractors → fall back to the old self-graded recognition card. Order shuffled by a seeded
shuffle. Rating: right on first tap = Good (3), wrong = Again (1); after a wrong tap the right option is marked and the
item details are shown. Keys 1–6 pick.

**Fill.** The shown form is the first variant of `t` (before " / ", without parentheses). Letters only are hidden;
the first letter of each word, spaces and punctuation always stay. Hidden share: 30 % (s < 5), 50 % (s < 10), 70 %
otherwise, at least one letter; positions from a seeded shuffle. Words with fewer than 3 letters go to write instead.
The learner types the whole word (one input, reuses tolerant checking and "I was right"), rated like write.

**Recording.** `ReviewMode` gains `choose` and `fill`; `recog` remains for old events and the fallback.

## Approaches considered

1. Pure stability tiers with fixed random mix (ignores course level) — rejected: Matic wants both.
2. Level only (A1 always choice) — rejected: an A1 learner never practises spelling.
3. **Stability tiers shifted by level, plus deterministic jitter** — chosen.

Typing only the missing letters into separate boxes was considered for fill; one input for the whole word is simpler
on phones and reuses the checker.

**Sounds.** Two short tones made with Web Audio (no files, nothing leaves the device): right = two rising notes,
wrong = one low soft note, about 0.2 s, quiet. Stored as `meta.sounds` (per device, like the colour scheme); missing
means on. The AudioContext is created on the first answer (a user gesture), so autoplay rules don't block it.
