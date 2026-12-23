# tools Specification

## Purpose

Outside reference tools, such as dictionaries and pronunciation sites, that the learner opens from the app, including
"Look up" for a word, while the app tells them before any word leaves the device.

## Requirements

### Requirement: Tools section
The app SHALL offer a Tools section listing outside reference tools for the active course's target and source
languages, each with its name, language and a one-line description, and SHALL let the person open each tool.

#### Scenario: Slovenian course
- **WHEN** Kaja, taking cs-sl, opens Tools
- **THEN** Fran appears under Slovenian and the Internetová jazyková příručka under Czech

### Requirement: Look up a word
A word card, after the answer is shown, and a Library item SHALL offer "Look up", which opens the person's chosen
tool for the target language with the word filled in, in the system browser.

#### Scenario: Look up on a card
- **WHEN** the card for "miza" is revealed and Kaja taps Look up with Fran chosen
- **THEN** the browser opens Fran's search for "miza"

### Requirement: Own tools
A person SHALL be able to add, edit and remove their own tools (name, language, address with `{q}` for the word);
own tools SHALL sync to the person's other devices. An address without `{q}` SHALL open as a plain link.

#### Scenario: Add a tool
- **WHEN** Matic adds "Termania" for Slovenian with an address containing {q}
- **THEN** it appears in Tools on his phone and computer and can be chosen for Look up

#### Scenario: Adding a tool does not change Look up
- **WHEN** Matic adds "Termania" and has not chosen it for Look up
- **THEN** Look up keeps using the tool it used before (Fran by default)

### Requirement: Tools disclose what leaves the device
Before the first look-up in a tool, the app SHALL tell the person that the word is sent to that site and opens in the
browser, and SHALL never contact a tool without the person's action.

#### Scenario: First look-up
- **WHEN** a person looks up a word in a tool for the first time
- **THEN** a notice names the site and waits for OK before opening it
