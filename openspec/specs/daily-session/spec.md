# daily-session Specification

## Purpose

The daily session is the core of Jeziky: about 15 minutes of mixed practice built fresh each day from the learner's
course (word cards, one grammar topic, one reading, one speaking task and an outside tip of the day).

## Requirements

### Requirement: Session plan fits the time budget
The app SHALL build each day's session from due reviews and new items within the course's minutes setting, capping
reviews at the larger of 20 and 60 % of the budget at about 8 seconds per review, and SHALL show an estimated length.

#### Scenario: Normal day
- **WHEN** a learner with a 15-minute course opens Today
- **THEN** the session lists the due cards (at most the cap) plus the remaining new items for the day, and an estimate in minutes

### Requirement: Fewer new items when there is a backlog
The app SHALL introduce at most 3 new items in a session when more items are due than the review cap allows.

#### Scenario: Large backlog
- **WHEN** more cards are due than fit in today's budget
- **THEN** the session introduces no more than 3 new items

### Requirement: New cards interleaved with reviews
The app SHALL place one new card after every three reviews, and new cards SHALL come early when there are few reviews.

#### Scenario: Seven reviews and two new items
- **WHEN** the session has 7 due reviews and 2 new items
- **THEN** the order is three reviews, one new, three reviews, one new, one review

### Requirement: One extra of each kind per day
The session SHALL include a grammar topic, a reading and a speaking task only if that kind was not already done
today, and SHALL always offer a tip of the day.

#### Scenario: Grammar already done today
- **WHEN** the learner already finished a grammar topic today and starts another session
- **THEN** the new session has no grammar step but still has cards and the tip of the day

### Requirement: Grammar order and review
The app SHALL pick the first unfinished grammar topic up to the learner's current unit; when every topic is done it
SHALL pick five drills for review, those answered wrong last time first, then those practised longest ago.

#### Scenario: All grammar topics finished
- **WHEN** every grammar topic up to the current unit has been done
- **THEN** the grammar step shows five review drills, starting with drills answered wrong last time

### Requirement: Reading unlocked by vocabulary
The app SHALL offer a unit's reading only after the learner has seen at least half of that unit's items.

#### Scenario: Unit barely started
- **WHEN** the learner has seen 10 of the 40 items in the current unit
- **THEN** no reading from that unit is offered

### Requirement: Tip of the day rotates
The app SHALL rotate the tip of the day through listen, read, watch and speak, prefer tips at the course level and
avoid tips done in the last 30 days, and SHALL let the learner skip to another tip.

#### Scenario: Skip a tip
- **WHEN** the learner taps for another tip
- **THEN** a different tip is shown

### Requirement: Finished session is recorded
The app SHALL record a session activity event when the learner finishes the daily session.

#### Scenario: Session finished
- **WHEN** the learner completes the last step of the daily session
- **THEN** a session event is stored and today counts as a practice day
