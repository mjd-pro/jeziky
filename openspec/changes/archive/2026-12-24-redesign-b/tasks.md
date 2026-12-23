## 1. Base

- [x] 1.1 Canvas neutrals (light paper, dark Field charcoal) in `app.css`; contrast test against the new backgrounds
- [x] 1.2 Glow layer (tall on Home, short elsewhere), white top bar until scrolled (`data-scrolled`)
- [x] 1.3 Glass cards, gradient primary buttons, rating buttons as on the canvas

## 2. Screens

- [x] 2.1 Home direction B (header, greeting + date, streak card with week dots, white start button, today's steps, tip, progress); two columns from 980 px
- [x] 2.2 Session header: close, progress bar, "n / m", step chips with "+N"
- [x] 2.3 Settings: scheme cards with canvas swatches and descriptions
- [x] 2.4 i18n (cs, sl, en): greeting, today's plan, scheme descriptions; unit tests for new logic (step chips, date label)

## 3. Checks

- [x] 3.1 `npm run dev` at 375 px and 1280 px, light and dark, against the canvas boards
- [x] 3.2 `npm run typecheck`, `npm test`, `npx openspec validate --all --strict`
