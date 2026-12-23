# library Specification

## Purpose

The Library lets the learner browse every unit of a course outside the daily session: its words, grammar topics with
drills, readings and speaking tasks, so they can revisit or work ahead at their own pace.

## Requirements

### Requirement: Browse units
The Library SHALL list the course's units by level and order, with each unit's progress (items seen and learned),
and open a unit to show its words, grammar, readings and speaking tasks.

#### Scenario: Open a unit
- **WHEN** the learner opens "Pozdravi in predstavitev" in the Library
- **THEN** the unit's words, grammar topics, readings and speaking tasks are shown

### Requirement: Grammar drills in the Library
The Library SHALL let the learner read a grammar topic and run its drills, with an explanation after each answer.

#### Scenario: Run drills
- **WHEN** the learner starts the drills of a grammar topic
- **THEN** the drills run one by one and each shows its explanation after answering

### Requirement: Reading with help
A reading SHALL show the text, a glossary, comprehension questions and a translation that is hidden until requested.

#### Scenario: Show translation
- **WHEN** the learner taps to show the translation
- **THEN** the full translation appears below the text

### Requirement: Speaking practice
A speaking task SHALL show the task, useful phrases and a model answer that can be read aloud, and SHALL let the
learner record themselves (when a microphone is available) and play the recording back on the device.

#### Scenario: Record and compare
- **WHEN** the learner records an answer and then plays the model
- **THEN** both can be played back and the recording stays on the device
