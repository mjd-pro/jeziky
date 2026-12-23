## MODIFIED Requirements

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
