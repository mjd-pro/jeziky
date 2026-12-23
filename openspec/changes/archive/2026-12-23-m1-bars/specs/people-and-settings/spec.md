## MODIFIED Requirements

### Requirement: Theme
The app SHALL offer light, dark and system themes; system SHALL follow the device's dark mode and update when it
changes. The app SHALL also offer six colour schemes, Vydra (default, the icon's blue to teal), Fialová, Les,
Západ, Sépie (warm browns) and Černobílá (black accents in light, near-white in dark), each readable in both themes.

#### Scenario: Device switches to dark
- **WHEN** the theme is System and the device switches to dark mode
- **THEN** the app turns dark without a restart

#### Scenario: Pick Sépie
- **WHEN** the person picks Sépie in Settings
- **THEN** buttons, the top glow and accents turn warm brown in both light and dark themes

#### Scenario: Android phone in dark mode
- **WHEN** the theme is System and the Android phone is in dark mode
- **THEN** the app opens dark, status and navigation bars included
