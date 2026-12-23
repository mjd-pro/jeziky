## MODIFIED Requirements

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
