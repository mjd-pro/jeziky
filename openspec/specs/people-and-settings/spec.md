# people-and-settings Specification

## Purpose

Several people can share one installation, each with their own interface language, courses, CEFR level and daily
targets, and each device has its own look (theme) and voice settings.

## Requirements

### Requirement: People with their own interface language
The app SHALL keep a list of people, each with a name, colour and interface language (Czech, Slovenian or English),
and SHALL show the whole interface in the active person's language. The interface language SHALL be changeable in
Settings at any time, and changing it SHALL NOT change the person's courses, course content or progress.

#### Scenario: Switch person
- **WHEN** Kaja (Czech interface) hands the phone to Matic (Slovenian interface) and he selects himself
- **THEN** the interface switches to Slovenian and shows his courses

#### Scenario: Change app language
- **WHEN** Kaja, taking cs-sl, switches the app language to English in Settings
- **THEN** menus and buttons are in English, while her cs-sl course, its Czech explanations and her progress stay as they were

### Requirement: Course settings
Each course SHALL have a CEFR level, new items per day, minutes per day and a weekly goal; levels without content
SHALL not be selectable and unavailable courses SHALL be marked as coming soon.

#### Scenario: Choose B1
- **WHEN** the learner opens the level choice for cs-sl
- **THEN** B1 can be selected and B2–C2 cannot

### Requirement: Theme
The app SHALL offer light, dark and system themes; system SHALL follow the device's dark mode and update when it
changes. The app SHALL also offer six colour schemes, Vydra (default, the icon's blue to teal), Fialová, Les,
Západ, Sépie (warm browns) and Černobílá (black accents in light, near-white in dark), each readable in both themes. Settings SHALL show the schemes as cards with a gradient swatch, the
name and a short description, the chosen one marked.

#### Scenario: Device switches to dark
- **WHEN** the theme is System and the device switches to dark mode
- **THEN** the app turns dark without a restart

#### Scenario: Pick Sépie
- **WHEN** the person picks Sépie in Settings
- **THEN** buttons, the top glow and accents turn warm brown in both light and dark themes

#### Scenario: Android phone in dark mode
- **WHEN** the theme is System and the Android phone is in dark mode
- **THEN** the app opens dark, status and navigation bars included

#### Scenario: Scheme cards
- **WHEN** Kaja opens Settings
- **THEN** she sees six scheme cards with swatches, and Vydra is marked as chosen

### Requirement: Device voices
The app SHALL use the text-to-speech voices installed on the device, let the learner test them in Settings, hide
speaker buttons when there is no voice for the language and say how to install one.

#### Scenario: No Slovenian voice
- **WHEN** no Slovenian voice is installed
- **THEN** speaker buttons are hidden and Settings explains how to add a voice on this platform

### Requirement: Backup
The desktop app SHALL let the learner export a backup file of all data; on a phone the app SHALL explain that
backups are made on the computer, which has the same data through sync.

#### Scenario: Backup on a phone
- **WHEN** the learner opens backup on Android
- **THEN** the app explains to export the backup on the computer
