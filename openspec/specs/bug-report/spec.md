# bug-report Specification

## Purpose

Every screen offers a small "report a mistake by e-mail" link that opens a pre-filled e-mail to the developer with
where the user is in the app, so that the user only has to describe what happened.

## Requirements

### Requirement: Report link on every screen
The app SHALL show a report link at the end of every screen that opens a mailto: e-mail to matic@mjd.si.

#### Scenario: Tap the link
- **WHEN** the user taps the report link
- **THEN** the device's mail app opens with the address, subject and body filled in

### Requirement: Location in the app is included
Each screen and step SHALL report where the user is (screen, step, unit, item, drill, reading, speaking task,
course, level, interface language); the e-mail subject SHALL name the app version and the location, and the body
SHALL list these values with version, platform and time under a technical section.

#### Scenario: Report from a grammar drill
- **WHEN** the user reports from a drill in the Library
- **THEN** the subject contains the version and "Knjižnica / … / <drill id>" and the body lists the unit and drill

#### Scenario: Leaving a screen
- **WHEN** the user moves to another screen
- **THEN** values the old screen set but the new one does not are no longer included
