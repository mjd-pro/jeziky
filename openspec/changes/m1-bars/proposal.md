## Why

The bottom of the screens is empty space, and the way to Library, Stats, Sync and Settings is a grid of big buttons
on the home screen only (BUGS.md F-004). Matic wants a bar at the bottom with the logo and the main buttons on a
frosted-glass background, and a top bar that stays in place while the page scrolls. Drawn on the "Jeziky 0.2
redesign" canvas (Main, TodayDesktop).

On Android the "System" theme always stays light (BUGS.md B-003): the lite APK's Android theme is light-only, so
its WebView never reports dark mode to the page.

## What Changes

- A frosted bottom bar on the main screens: the otter icon (phone) or icon and logo (wide screens), and Dnes,
  Knihovna, Statistiky, Sync, Nastavení with the current one marked. It is hidden during practice and on the people
  screens.
- The top bar of every screen stays at the top while scrolling, on the same frosted background.
- The lite APK gets a day/night Android theme (dark variant in `res/values-night`), so System follows the phone.
- The home screen's grid of navigation buttons goes; "Change person" stays.

## Impact

- New spec: navigation. Modified: people-and-settings (Theme, Android scenario).
- Code: src/ui (new BottomBar, TopBar, Home), src/styles/app.css, android-lite/res.
