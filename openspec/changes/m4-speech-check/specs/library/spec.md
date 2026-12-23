## MODIFIED Requirements

### Requirement: Speaking practice
A speaking task SHALL show the task, useful phrases and a model answer that can be read aloud, and SHALL let the
learner record themselves (when a microphone is available) and play the recording back on the device. The app's own
recordings SHALL stay on the device.

#### Scenario: Record and compare
- **WHEN** the learner records an answer and then plays the model
- **THEN** both can be played back and the recording stays on the device

## ADDED Requirements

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
