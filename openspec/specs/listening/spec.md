# listening Specification

## Purpose

Listening practice: a short daily step with sentences from the course, played by the device voice, as dictation or as choosing the meaning, and readings that can be answered by ear first.

## Requirements

### Requirement: Listening step in the daily practice
The daily practice SHALL include a listening step of four sentences once per day, when the learner has met enough
words that have example sentences. The sentences SHALL be example sentences of words already seen, and a sentence
heard in the last seven days SHALL NOT be chosen again while others are available.

#### Scenario: First listening step
- **WHEN** Kaja has seen the words of the first unit and starts today's practice
- **THEN** the practice contains a listening step with four sentences from those words

#### Scenario: Too little seen
- **WHEN** a learner has seen fewer than four words with example sentences
- **THEN** the practice has no listening step

### Requirement: Playback
Each sentence SHALL be played by the device voice for the course language, at normal or slow speed, as many times as
the learner wants, and SHALL show how often it was played. Without a voice the step SHALL explain how to add one and
SHALL let the learner skip it.

#### Scenario: Slow replay
- **WHEN** Kaja taps Slow
- **THEN** the sentence is played again more slowly and the play count goes up

### Requirement: Dictation
In dictation mode the learner SHALL write what they heard; the check SHALL mark each word as right, a typo (accents
or one wrong letter), wrong or missing, ignore case and punctuation, and then show the sentence and its translation.

#### Scenario: One typo
- **WHEN** Kaja writes "Dober dan, gospa Novk" for "Dober dan, gospa Novak!"
- **THEN** three words are marked right, "Novak" is marked as a typo and the result says almost right

### Requirement: Understanding
In understanding mode the learner SHALL pick the sentence's meaning from four options in the source language; the
wrong options SHALL be meanings of other example sentences, and the sentence is shown after answering.

#### Scenario: Pick the meaning
- **WHEN** Kaja hears a sentence and picks an option
- **THEN** the right option is marked, and the sentence and its translation are shown

### Requirement: Answering questions by ear
A reading SHALL offer "Listen first": the text and glossary stay hidden while the reading is played and the
questions are answered, and the learner can show the text at any time.

#### Scenario: Listen to a reading
- **WHEN** Kaja turns on Listen first and plays the reading
- **THEN** she hears the text and answers the questions without seeing it

### Requirement: Listening is recorded
A finished listening step SHALL be recorded with its sentences and score, so it counts for today's activity, syncs,
and the sentences are not repeated within the week.

#### Scenario: Finish the step
- **WHEN** Kaja finishes the four sentences
- **THEN** the step is recorded and tomorrow's step uses other sentences
