# look Specification

## Purpose

How Jeziky looks on every screen, following the "Jeziky 0.2 redesign" canvas (direction B): warm paper or charcoal
surfaces, the colour scheme glowing behind the top, frosted glass cards, and a Home built around today's practice.

## Requirements

### Requirement: Warm surfaces and scheme glow
The app SHALL use warm paper surfaces in the light theme and warm charcoal in the dark theme, and SHALL show the
chosen colour scheme as a glow behind the top of every screen that fades into the background: tall on Home, shorter
on all other screens. Text placed on the glow SHALL be white.

#### Scenario: Home in light theme with Vydra
- **WHEN** Kaja opens Home in the light theme with the Vydra scheme
- **THEN** a blue-to-teal glow sits behind the top and fades into warm paper, and the greeting on it is white

#### Scenario: Practice screen
- **WHEN** a practice session is running
- **THEN** the glow behind the header is shorter than on Home

### Requirement: Frosted cards
Content cards SHALL be frosted, translucent glass with rounded corners, readable in both themes over the glow and
over the plain background.

#### Scenario: Card over the glow
- **WHEN** a card sits partly over the glow
- **THEN** its text keeps its normal colour and stays readable

### Requirement: Home built around today
Home SHALL show the person's avatar, name and course with a sync pill, a greeting with today's date, a streak card
(streak, best streak, weekly goal and the week's days: done in green with a check, rest day dashed, today ringed),
a button that starts today's practice with its estimated minutes, the list of today's steps, the tip of the day and
progress by level. From 980 px wide the plan SHALL be on the left and streak, tip and progress on the right.

#### Scenario: Phone
- **WHEN** Kaja opens Home on her phone before practising
- **THEN** she sees the greeting, her streak card, a white start button with the minutes, and today's steps below

#### Scenario: Wide desktop window
- **WHEN** Home is shown 1280 px wide
- **THEN** today's plan with its start button is on the left and the streak, tip and progress are on the right

#### Scenario: Today done
- **WHEN** today's practice is done and nothing is left
- **THEN** the start button offers extra practice instead

### Requirement: Session header
During practice the header SHALL show a close button, a progress bar with the step number out of all steps, and one
chip per step (done with a check, the current one highlighted); later steps beyond three SHALL be summed up as "+N".

#### Scenario: Second of five steps
- **WHEN** Kaja is in the grammar step of a five-step session
- **THEN** the header shows "2 / 5", the vocabulary chip with a check, grammar highlighted, the next step and "+2"
