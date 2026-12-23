## MODIFIED Requirements

### Requirement: Browse units
The Library SHALL list the course's units by level and order, with each unit's progress (items seen and learned,
and grammar topics, readings and speaking tasks done), and open a unit to show its words, grammar, readings and
speaking tasks.

#### Scenario: Open a unit
- **WHEN** the learner opens "Pozdravi in predstavitev" in the Library
- **THEN** the unit's words, grammar topics, readings and speaking tasks are shown

#### Scenario: Unit with only tasks done
- **WHEN** the learner has finished a reading of a unit but seen none of its words
- **THEN** the unit list shows the unit as started, with one task done

## ADDED Requirements

### Requirement: Library work counts
Finishing a grammar topic's drills, a reading or a speaking task in the Library SHALL be recorded the same way as in
the daily practice, and the task SHALL then be marked as done in the unit.

#### Scenario: Speaking task in the Library
- **WHEN** Kaja finishes a speaking task in the Library and rates it
- **THEN** it is marked done, counts for today's activity, and the daily practice offers a different speaking task

#### Scenario: Reading in the Library
- **WHEN** Kaja answers all questions of a reading in the Library and continues
- **THEN** the reading is marked done with her score and syncs to her other devices

### Requirement: Written answers are kept
A speaking task SHALL keep what the learner wrote: as a draft on the device while unfinished, and with the finished
task once rated, so reopening the task shows the answer again.

#### Scenario: Leave and come back
- **WHEN** Kaja writes an answer, leaves the unit and opens the task again
- **THEN** her text is still there

#### Scenario: Answer after finishing
- **WHEN** Kaja finishes a speaking task with a written answer
- **THEN** reopening the task on any synced device shows that answer
