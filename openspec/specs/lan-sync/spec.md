# lan-sync Specification

## Purpose

Progress syncs between the learner's devices over the local Wi-Fi with no cloud and no account; the desktop app (or
a headless hub) is the hub, and phones pair with it by QR code or by address and code.

## Requirements

### Requirement: Desktop app is a LAN hub
The desktop app SHALL run a sync hub on port 47821 on the local network and keep its data in jezik-hub.json in the
app's user-data folder, with a .bak copy.

#### Scenario: Desktop app running
- **WHEN** the desktop app is open
- **THEN** devices on the same network can reach its hub on port 47821

### Requirement: Pairing by QR code or code
The hub SHALL show a jezik://pair QR code with its id, name, token and addresses, and an 8-character pairing code
written as ABCD-2345 using an alphabet without 0, O, 1, I and L; a client SHALL accept either.

#### Scenario: Pair by typing
- **WHEN** the learner types the hub address and the code "abcd 2345"
- **THEN** the client normalises it to ABCD2345 and pairs

#### Scenario: Wrong hub at a known address
- **WHEN** a different hub answers at a paired address
- **THEN** the client refuses to sync with it

### Requirement: Merge without conflicts
Sync SHALL merge append-only events (reviews, drills, activities, flags) as a union by event id and SHALL merge
people and course documents by last write wins, including deletions.

#### Scenario: Both devices practised offline
- **WHEN** the phone and the computer each recorded reviews while apart and then sync
- **THEN** both hold all reviews from both devices and show the same progress

### Requirement: When sync runs
The client SHALL sync when the app opens, every minute while it is open and after each session, in rounds until
the hub has nothing more to send.

#### Scenario: Large first sync
- **WHEN** a newly paired phone pulls thousands of events
- **THEN** it keeps requesting rounds until the hub reports no more

### Requirement: Several hubs and people
A desktop app SHALL be able to connect to another computer's hub, and several people with separate progress SHALL be
able to share the same devices.

#### Scenario: Second computer
- **WHEN** a second computer connects to the first with Sync → Connect to another computer
- **THEN** any device can sync with either computer

### Requirement: Headless hub
The project SHALL provide a headless hub (npm run hub) that prints its pairing QR code in the terminal.

#### Scenario: Always-on PC
- **WHEN** npm run hub is started on an always-on PC
- **THEN** the terminal shows a QR code that phones can pair with
