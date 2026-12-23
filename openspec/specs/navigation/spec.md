# navigation Specification

## Purpose

How the learner moves around the app: a bottom bar with the main sections and a top bar that stays in view while scrolling.

## Requirements

### Requirement: Bottom bar
A bar fixed to the bottom of the window SHALL show the app icon, plus the logo on wide windows, and buttons for
Today, Library, Stats, Sync and Settings, with the current screen marked. Its background SHALL be frosted and
semi-transparent, it SHALL leave room for the phone's gesture area, and it SHALL NOT cover the end of the page.

#### Scenario: Go to the Library
- **WHEN** Kaja is on Today and taps Library in the bottom bar
- **THEN** the Library opens and Library is marked in the bar

#### Scenario: Last item reachable
- **WHEN** a page is scrolled to its end
- **THEN** its last item is fully visible above the bar

### Requirement: Where the bottom bar shows
The bottom bar SHALL appear on Today, Library (with Tools), Stats, Sync and Settings once a person with a course is
chosen, and SHALL NOT appear during practice or on the people screens.

#### Scenario: Practice without the bar
- **WHEN** Kaja starts the daily practice
- **THEN** the bottom bar is not shown until she leaves the session

### Requirement: Sticky top bar
The top bar of each screen (back button, title, actions) SHALL stay at the top of the window while the page
scrolls and SHALL leave room for the phone's status bar. At the top of the page it SHALL be transparent, with white
text on the scheme glow; once the page scrolls it SHALL turn frosted with normal text.

#### Scenario: Scroll a long list
- **WHEN** Kaja scrolls down the Library
- **THEN** the title and the back and Tools buttons stay visible at the top on a frosted background

#### Scenario: Top of the page
- **WHEN** a screen has just opened
- **THEN** its top bar has no frosted background and its title is white on the glow
