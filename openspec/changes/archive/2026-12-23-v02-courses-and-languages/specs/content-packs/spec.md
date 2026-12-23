## ADDED Requirements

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
