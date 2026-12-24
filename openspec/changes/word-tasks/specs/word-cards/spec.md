## MODIFIED Requirements

### Requirement: Card mode follows maturity
The app SHALL introduce a new item first and then test it with a task that follows how well the item is known:
choosing from options while it is young, writing it from a partly shown word as it becomes stable, and writing it in
full (from the meaning, or after hearing it) when it is well known. Hearing SHALL be used only when a voice for the
target language is available.

#### Scenario: No target voice installed
- **WHEN** no voice for the target language is installed
- **THEN** items are never shown as listening

#### Scenario: Young word
- **WHEN** an item is still in learning and no neighbouring task is drawn
- **THEN** it is shown as a choice from options

## ADDED Requirements

### Requirement: Tasks follow the course level
The course level SHALL shift the steps between tasks: A1–A2 learners stay longer on the easier tasks and C1–C2
learners reach writing sooner.

#### Scenario: Same word, different levels
- **WHEN** an item has stability of 5 days in an A1 course and in a B2 course
- **THEN** the A1 learner chooses from options and the B2 learner writes the partly shown word

### Requirement: Tasks are mixed
About one card in four SHALL use the neighbouring easier or harder task. The task SHALL be the same for an item and
its number of reviews on every device and every time the card is drawn.

#### Scenario: Repeated rendering
- **WHEN** the same card with the same review history is shown twice
- **THEN** it gets the same task both times

### Requirement: Choosing from options
A choice task SHALL show either the target word with meanings to pick from or the meaning with target words to pick
from, with 4 options for A1–A2 courses and 6 from B1. A right first pick SHALL count as Good; a wrong pick SHALL count
as Again, mark the right option and show the item details.

#### Scenario: Wrong pick
- **WHEN** the learner picks a wrong meaning
- **THEN** the right option is marked, the item details are shown and the card is rated Again

#### Scenario: Options at B1
- **WHEN** a B1 learner gets a choice task
- **THEN** six options are shown

### Requirement: Wrong options from the pack
Wrong options SHALL come from the same pack and the same kind (word or phrase), preferring the same part of speech
and nearby units, and SHALL never match an accepted answer of the item. When fewer than two can be found, the card
SHALL fall back to self-graded recognition.

#### Scenario: Alternatives are not offered as wrong
- **WHEN** another item's text is an accepted answer of the current item
- **THEN** it is not offered as a wrong option

### Requirement: Partly shown word
A fill task SHALL show the meaning and the target word with some letters replaced by gaps, always keeping the first
letter of each word, spaces and punctuation, and hiding more letters the better the item is known. The learner SHALL
write the whole word, checked with tolerant answer checking. Words shorter than 3 letters SHALL be written in full
instead.

#### Scenario: Gaps keep the first letter
- **WHEN** the item "kava" is shown as a fill task
- **THEN** the word is shown starting with "k" with at least one letter hidden

### Requirement: Answer sounds
The app SHALL play a short sound when a card or grammar exercise is answered right and a different sound when it is
answered wrong (an almost-right answer counts as right). The sounds SHALL be generated on the device and SHALL be
switchable off in Settings, per device; they are on by default.

#### Scenario: Wrong choice
- **WHEN** sounds are on and the learner picks a wrong option
- **THEN** the wrong-answer sound plays

#### Scenario: Sounds off
- **WHEN** the learner turns answer sounds off in Settings
- **THEN** no answer sound plays on this device
