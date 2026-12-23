# library Specification

## Purpose

The Library lets the learner browse every unit of a course outside the daily session: its words, grammar topics with
drills, readings and speaking tasks, so they can revisit or work ahead at their own pace.

## Requirements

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
learner record themselves (when a microphone is available) and play the recording back on the device. The app's own
recordings SHALL stay on the device.

#### Scenario: Record and compare
- **WHEN** the learner records an answer and then plays the model
- **THEN** both can be played back and the recording stays on the device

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

### Requirement: Speech to text on Android
On Android a speaking task SHALL offer to transcribe what the learner says in the course language into the answer
field, showing partial text while speaking, so it can be corrected before comparing.

#### Scenario: Speak an answer
- **WHEN** Kaja taps Speak and says "Dober dan, jaz sem Kaja"
- **THEN** the text appears in the answer field

#### Scenario: No recogniser
- **WHEN** the device has no speech recogniser (e.g. the desktop app)
- **THEN** there is no Speak button and the screen says to type the answer instead

### Requirement: Disclosure before speech leaves the device
Before the first transcription on a device, the app SHALL explain that the phone's recogniser may send the voice to
its provider (usually Google) unless offline speech is installed, and SHALL transcribe only after the learner agrees.
The learner SHALL be able to turn transcription off again in Settings.

#### Scenario: First use
- **WHEN** Kaja taps Speak for the first time on her phone
- **THEN** the explanation appears and nothing is recorded until she agrees

### Requirement: Compare with the model answer
After writing or speaking an answer, the learner SHALL be able to compare it with the model answer: words also in
the model are marked, near misses show the model's spelling, and each useful phrase shows whether it was used. Words
that are not in the model SHALL NOT be marked wrong.

#### Scenario: Missing accents
- **WHEN** Kaja's answer is "Zivim v Kranju" and the model contains "Živim v Ljubljani"
- **THEN** "Zivim" is marked as a near miss of "Živim", "v" as matching, and "Kranju" is left unmarked
