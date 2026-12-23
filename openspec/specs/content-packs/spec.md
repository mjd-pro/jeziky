# content-packs Specification

## Purpose

Course content lives in language-pair packs (first: cs-sl, a Czech speaker learning Slovenian) whose format is
defined in docs/CONTENT-SPEC.md, so that content can grow or be corrected without losing anyone's progress.

## Requirements

### Requirement: Pack structure
A pack SHALL consist of units with items, grammar topics with drills, readings and speaking tasks, plus a list of
outside resources, in the JSON format of docs/CONTENT-SPEC.md, and a new language pair SHALL need only a new folder
and one entry in the pack index.

#### Scenario: Add a pair
- **WHEN** a new pack folder and its index entry are added
- **THEN** the course appears in the course list

### Requirement: Progress survives content changes
Progress SHALL be keyed by stable item, drill and task ids, and items removed from a pack SHALL be ignored rather than
break scheduling.

#### Scenario: Item removed
- **WHEN** an item the learner has reviewed is removed from the pack
- **THEN** it no longer appears in sessions and the rest of the schedule is unchanged

### Requirement: Learning order by level
The app SHALL teach units from the course's chosen level upwards, in unit order, and treat the first unit with unseen
items as the learner's current unit.

#### Scenario: Course at A2
- **WHEN** a course is set to A2
- **THEN** new items come from A2 units first, in order

### Requirement: Courses in v0.2
The app SHALL offer three courses: cs-sl (Czech speaker learning Slovenian), cs-en (Czech speaker learning English)
and en-cs (English speaker learning Czech), each with content at A1, A2 and B1, ten units per level, on the theme
order of docs/CURRICULUM.md.

#### Scenario: English speaker starts Czech
- **WHEN** a new person picks English → Czech at A1
- **THEN** the first session uses en-cs unit a1-01 with English explanations and Czech target words

### Requirement: Content is validated
Every unit of every pack SHALL pass scripts/validate-pack.mjs (format, ids, drill answers, gap markers) with no
errors, and the test suite SHALL fail when a unit does not.

#### Scenario: Broken drill
- **WHEN** a choice drill's answer index points past its options
- **THEN** `npm test` fails and names the unit and drill
