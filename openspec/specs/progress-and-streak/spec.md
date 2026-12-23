# progress-and-streak Specification

## Purpose

Light gamification that encourages a daily habit without pressure: a streak that forgives a rest day, a weekly goal,
an activity calendar and progress bars per CEFR level.

## Requirements

### Requirement: Practice day
A day SHALL count as a practice day when the learner finished the daily session or did at least 10 reviews that day.

#### Scenario: Ten reviews without finishing
- **WHEN** the learner did 10 reviews but did not finish the session
- **THEN** the day still counts as a practice day

### Requirement: Streak with an automatic rest day
The streak SHALL count consecutive practice days and forgive one missed day per 7 days as a rest day; two missed days
in a row, or two misses within 7 days, SHALL end it. The best streak ever SHALL be shown too.

#### Scenario: One missed day
- **WHEN** the learner practised every day of the week except Wednesday
- **THEN** the streak continues and Wednesday is shown as a rest day

#### Scenario: Two missed days in a row
- **WHEN** the learner skipped Tuesday and Wednesday
- **THEN** the streak ends

### Requirement: Weekly goal
The app SHALL show the practice days of the current Monday-to-Sunday week against the course's weekly goal.

#### Scenario: Goal of 5 days
- **WHEN** the learner has practised on 3 days this week with a goal of 5
- **THEN** the week view shows 3 of 5

### Requirement: Level progress
The app SHALL show, per CEFR level, how many items are seen, learned (in review) and mastered (stability of 21 days
or more) out of the level's total.

#### Scenario: A1 progress
- **WHEN** the learner opens Stats
- **THEN** A1 and A2 show seen, learned and mastered counts out of their item totals

### Requirement: Activity calendar
The app SHALL show the last 16 weeks of activity as a Monday-aligned calendar.

#### Scenario: Stats calendar
- **WHEN** the learner opens Stats
- **THEN** a 16-week calendar marks practice days
