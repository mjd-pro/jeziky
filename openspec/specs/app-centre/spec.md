# app-centre Specification

## Purpose

The desktop app shows itself to the Lutrik App Centre the way every Lutrik app does: which version is installed and
running, a safe close for updates, recent courses to jump back into, and a release path through signed App Centre
releases. Nothing of this leaves the computer.

## Requirements

### Requirement: Installed heartbeat
On every start the desktop app SHALL write its entry `installed/jeziky.json` in the shared Lutrik folder (version,
install kind, executable path, platform, start time, process id, control address) and SHALL add the stop time on a
clean quit. A failure to write SHALL never stop the app from starting.

#### Scenario: Started from the installer build
- **WHEN** Kaja starts Jeziky 0.3.0 installed with the Windows Setup
- **THEN** `%APPDATA%\Lutrik\installed\jeziky.json` says version 0.3.0, install kind `nsis` and the running process id

#### Scenario: Quit normally
- **WHEN** she closes the window
- **THEN** the same file gains a stop time and Jeziky has saved its hub data

#### Scenario: Shared folder not writable
- **WHEN** the shared Lutrik folder can't be written
- **THEN** Jeziky starts and works as usual and only logs the problem

### Requirement: Close for an update
While the desktop app runs, it SHALL answer the App Centre on its control pipe: a ping with its id, version and
process id, and a request to close for an update by saving its hub data, agreeing and quitting.

#### Scenario: Update now
- **WHEN** the App Centre asks a running Jeziky to close for an update
- **THEN** Jeziky saves its data, replies that it agrees and quits

### Requirement: Recent courses
After a practice session on the desktop, the app SHALL remember the person and course in the recents kind `courses`
(title: the course name in the app's language; detail: the person's name; no file paths), newest first, at most 10,
and SHALL publish the list to the App Centre on every start. The Android app SHALL keep no such list.

#### Scenario: Session finished
- **WHEN** Kaja finishes today's session in Czech → Slovenian on the desktop
- **THEN** the top recent course is that course with her name as detail

#### Scenario: Same course again
- **WHEN** she practises the same course again the next day
- **THEN** it moves to the top and appears only once

### Requirement: Open a course from the App Centre
The desktop app SHALL accept the action `jeziky/open-course` with a person and a course, at start or while running,
and SHALL open that person's course; an unknown person or course SHALL open the app normally. The app SHALL refuse
actions it does not declare.

#### Scenario: Recent course clicked while Jeziky is closed
- **WHEN** Kaja clicks her Czech → Slovenian course in the App Centre's recents while Jeziky is not running
- **THEN** Jeziky starts on her Czech → Slovenian course

#### Scenario: Course was deleted
- **WHEN** the recent item names a course that no longer exists
- **THEN** Jeziky opens on its usual start screen

### Requirement: App Centre release
Pushing a tag `jeziky-v<version>` SHALL build the Windows (Setup, portable) and Linux (rpm, AppImage) installers, stop
before building if the version in `package.json` differs from the tag or the OpenSpec check fails, list every installer
in a `SHA256SUMS` signed with the Lutrik key, and publish them as release `jeziky-v<version>` in the public releases
repository with the catalogue updated.

#### Scenario: Version mismatch
- **WHEN** Matic pushes `jeziky-v0.3.0` while `package.json` still says 0.2.0
- **THEN** the run stops with an error and nothing is published

#### Scenario: Release published
- **WHEN** the run for `jeziky-v0.3.0` succeeds
- **THEN** the App Centre catalogue lists Jeziky 0.3.0 with checksummed, signed installers

### Requirement: Packaging requires valid specs
Building installers locally or in a release SHALL first run the Lutrik OpenSpec check and SHALL stop when the specs are
missing or fail strict validation.

#### Scenario: Invalid change left behind
- **WHEN** an unfinished, invalid change lies in `openspec/changes/` and `npm run dist:win` runs
- **THEN** the build stops before packaging and names the problem
