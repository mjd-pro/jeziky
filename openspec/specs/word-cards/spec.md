# word-cards Specification

## Purpose

Vocabulary and phrase cards scheduled with spaced repetition (FSRS), shown in different ways as an item matures, with
tolerant checking of typed answers so that small slips do not count as failures.

## Requirements

### Requirement: Deterministic scheduling from the review log
The app SHALL compute every item's schedule by replaying the stored review events in time order with FSRS without
fuzz, so that every device with the same events shows the same due dates.

#### Scenario: Two devices after sync
- **WHEN** a phone and a computer hold the same review events
- **THEN** both show the same due cards on the same day

#### Scenario: Clock skew between devices
- **WHEN** a review event has an earlier timestamp than the item's previous review
- **THEN** it is applied at the previous review's time

### Requirement: Card mode follows maturity
The app SHALL introduce a new item first, show recognition while it is young (not in review or stability under 3
days), and later mix typing from the meaning and typing after hearing it; hearing SHALL be used only when a voice
for the target language is available.

#### Scenario: No target voice installed
- **WHEN** no voice for the target language is installed
- **THEN** mature items are shown as recognition or typing, never as listening

### Requirement: Tolerant answer checking
The app SHALL accept a typed answer as exact when it matches an accepted answer after lower-casing and removing
punctuation, and as almost right when it differs only in diacritics or, for answers of 5 or more letters, by one edit.

#### Scenario: Missing háček
- **WHEN** the expected answer is "čaj" and the learner types "caj"
- **THEN** the answer counts as almost right and the correct form is shown

#### Scenario: Alternatives
- **WHEN** an item lists alternatives in alt or as "a / b"
- **THEN** any of them is accepted

### Requirement: Failed cards come back the same day
The app SHALL show a card again in the same session when its next due time is less than 30 minutes away.

#### Scenario: Card rated Again
- **WHEN** the learner rates a card Again
- **THEN** the card reappears later in the same session

### Requirement: False friend warning
The app SHALL warn about a false friend when an item has one, naming the look-alike source-language word and the
correct target-language word for its meaning.

#### Scenario: Slovenian stol
- **WHEN** the item "stol" is introduced to a Czech speaker
- **THEN** the card warns that Czech "stůl" is Slovenian "miza"

### Requirement: Report a content mistake
The app SHALL let the learner flag a card with a short note, keep flagged items in a list in Settings and let that
list be copied out.

#### Scenario: Flag a card
- **WHEN** the learner reports a mistake on a card
- **THEN** the item and note appear under Settings → Reported
