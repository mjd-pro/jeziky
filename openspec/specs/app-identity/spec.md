# app-identity Specification

## Purpose

The app is called Jeziky and has one ID on every platform, `si.lutrik.jeziky`, which never changes. People who used
the app under its old name, Jezik, keep their people, courses and progress: the desktop app copies the old data
folder, and phones get everything back through the computer's sync. Internal names that old devices and backups
rely on stay as they were.

## Requirements

### Requirement: Name and ID
The app SHALL be called Jeziky in every place a person sees its name (window, installer, launcher, app screens,
About), SHALL use the ID `si.lutrik.jeziky` on every platform, and SHALL never change that ID again.

#### Scenario: Installed on Windows
- **WHEN** Matic installs the 0.2.0 Windows installer
- **THEN** the Start menu, window title and uninstall entry say Jeziky

### Requirement: Desktop data carries over
On start, before any data is opened, the desktop app SHALL copy the data folder of the old app (`Jezik`) into its own
data folder if its own holds no data yet, leaving caches out, and SHALL keep the old folder unchanged.

#### Scenario: First start after the rename
- **WHEN** Kaja starts Jeziky 0.2.0 on a computer where Jezik 0.1 kept her progress and Jeziky has no data yet
- **THEN** her people, courses and progress are there, and the old `Jezik` folder still exists

#### Scenario: Jeziky already has data
- **WHEN** the Jeziky data folder already holds data
- **THEN** nothing is copied and nothing is overwritten

### Requirement: Phone data recovered through the hub
Because a new ID installs as a new app on Android, a phone's progress SHALL be recoverable by syncing with a hub
before installing Jeziky and pairing again afterwards; the release note SHALL say this in Slovenian.

#### Scenario: Kaja moves her phone to Jeziky
- **WHEN** she syncs Jezik with the computer, installs Jeziky and pairs it with the same computer
- **THEN** her people, courses and progress appear on the phone

### Requirement: Internal names stay
Sync, pairing, bridges, the local database and backups SHALL keep their `jezik` names so that devices still on 0.1
and old backups keep working with Jeziky.

#### Scenario: Old backup
- **WHEN** a backup saved by Jezik 0.1 is imported into Jeziky
- **THEN** it is accepted
