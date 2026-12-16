# TIPwars · Classic V0.1

A standalone, mobile-first, 30-day virtual golf strategy game for The Irish Par.

[GitHub Pages target](https://gavinolearygh.github.io/TIPWars/)

## The loop

Choose a starting profile and optionally a repeatable seed. On each of 30 virtual days, spend time, cash and energy improving **Stretch, Strength, Swing, Skill**, or recover, work for money, or buy an equipment fitting. Prices and limited coaching availability change daily; seeded events alter resources and present discounts or boosts. A 36-hole deterministic golf simulation closes the campaign. View results, track personal best on your device and replay.

## Architecture

- `src/engine.js` — headless state transitions, rules, activity economy, seeded markets/events, performance formula and final tournament; no DOM or storage.
- `src/app.js` — mobile browser interface and localStorage.
- `src/styles.css` — responsive presentation.
- `tests/engine.test.js` — automated rules and determinism tests.
- `.github/workflows/pages.yml` — test and deploy from main using GitHub Actions.

Run `npm test` (Node 20+) or serve the root using `python3 -m http.server 8000`.

## Provisional balance rules

- Starting cash $280–$420; 8 hours every day, 75 starting energy.
- Actions use 2–4 hours and may use cash and energy. A four-hour work shift earns $100. Two-hour recovery restores 31 energy and reduces fatigue by 23.
- Daily automatic regeneration gives 34 energy and removes 13 fatigue. Random events create additional gain/loss and market opportunities.
- Repeat gains diminish as skills approach 99. Fatigue reduces training efficiency and tournament readiness.
- Golf rating combines Stretch 14%, Strength 21%, Swing 35%, Skill 30%; plus balance, form, confidence and equipment, minus fatigue and low energy.
- Championship scoring simulates 36 holes with seeded outcomes whose distribution depends on the final rating.

## V0.1 limitations and questions to test

All constants and probabilities are provisional. Compare whether rest, work, golf practice or lessons dominate. Check if 30 days take 10–15 minutes, whether decisions feel meaningful, and whether tournament score distributions reward development enough. Events are currently automatic rather than multi-option dilemmas. Only one local game is saved; there are no accounts, backend, real-money transactions, real-world activity data or ranked challenges. Reproducibility is not anti-cheat security; Weekly Challenge will require a server-verifiable shared seed and action-log rules.

No other Irish Par repositories or applications are used.
