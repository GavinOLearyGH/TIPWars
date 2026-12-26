# TIPWars — The Range Arena V0.1A
An independent, headless tactical golf discovery engine. This is **not** the current TIPWars product or a Pages deployment. See [architecture and transition](docs/v0.1a-range-engine.md).

## Developer commands (Node 20+)
From repository root:
- `npm test --prefix range-arena`
- `node range-arena/scripts/lab.mjs inspect --format=play-3 --seed=example`
- `node range-arena/scripts/lab.mjs validate --count=1000`
- `node range-arena/scripts/lab.mjs simulate --count=100 --player=club --tip=tour`

Use `--format=front-nine` or `--format=all`, `--rough=off`, `--clear=off` to explore experimental clues. Inspection is developer-only and must never be imported by the player UI. Simulations balance both starting positions and both layout assignments per course pair.

## Public engine boundary
`createMatch({format, seed, first, clues})` returns `view(seat)`, `knowledge(seat)`, `legalShots(seat)`, `shoot({seat,cell,expectedRevision})`. Cell indexes are zero-based row-major. Render only the viewer's own shot records and aggregate opponent progress. Pass only `knowledge('tip')` into `chooseShot` with difficulty and a policy tie-break seed independent of the layout. Await the next revision before accepting another command.

No DOM, persistence, network calls, product registry changes or competition records. V0.1B will implement the Play 3 arena UI, V0.1C the Front Nine UI and mobile validation, V0.1D onboarding and local saves.

## V0.1B — Play 3 arena
Serve from the repository root with `python3 -m http.server 8000` and open `http://localhost:8000/range-arena/`. This is a standalone buildless prototype; the existing root application is not imported or modified. The private independent review copy contains only this directory's required runtime assets. No persistence, accounts, backend calls, Daily Touch, registry or competition behavior. Front Nine presentation follows in V0.1C.

Run the real browser journey with `node range-arena/scripts/arena-browser.mjs` after installing Playwright and Chromium/WebKit locally. The suite checks four viewport sizes, legal selection, lock, actual animation, replay and abandonment.

## V0.1C — Front Nine
Select Play 3 or Play 9 in the hub or arena setup. Play 9 uses the existing 9×9 engine and par-36 course, compact scorecard, and defaults to Fast pace. Both formats use the same deterministic shot and final-reply rules. See [verification and design decisions](docs/v0.1c-front-nine.md).

## V0.1C.1 — Competitive Course Views
Target Course is the hidden opponent layout; Your Course shows your own full layout and TIP's shots. Both competitors receive independent legal layouts of the selected format. TIP receives only attack knowledge. Play 9 is the player-facing name; the original front-nine route and internal format remain compatible. See [design and verification](docs/v0.1c1-competitive-course-views.md).

## V0.1C.2 — The War Wall
TIP's committed shots are presented on the rear wall (Your Course), then the arena returns to the player's prior view. Target, Rough, Clear and newly completed holes have distinct visual treatments; Normal, Fast and reduced-motion pacing are supported. The public hub promotes Play 3 and Play 9 only. Existing legacy deep links remain as a compatibility boundary.

## V0.1C.3 — Shot Pace Refinement
Fast uses the exact previous Normal flight and rear-wall timings. Normal gives TIP more time to line up, and the impact/result remains visible for 1.6 seconds. Reduced motion and all engine behavior are unchanged; Play 9 still defaults to Fast.

## V0.1C.4 — Arena Showcase
The hub now presents a full-proportion, square 7×7 illustrative wall, shared vector golf symbols, a perspective tee mat and one short decorative shot/impact sequence. The preview uses fixed synthetic observations and does not create a match, perform storage operations, or register activity. Reduced motion shows the final static board, and smaller viewports scale the complete board without squashing cells. Play 3 and Play 9 remain the only public entry points.

## V0.1D — Ecosystem Readiness & Daily Touch Integration
Public identity is `tipwars-arena`; the old campaign identity remains private and independently compatible. A newly accepted full human-vs-TIP Play 3 or Play 9 match earns one qualifying activity only after the final engine revision, including the equal-shot reply. No reward UI, saved-match/Resume behaviour or gameplay change. See [adoption and verification](docs/v0.1d-ecosystem-readiness.md).

## V0.1D.1 — Return to Clubhouse
Completed matches show **Play again** and **Return to Clubhouse**. The latter opens the existing Pages launcher in the same tab, with a bounded wait for an already-started Daily Touch write. The action is hidden during play, final reply, animations and new-match setup. Match mechanics, completion eligibility, receipt and ledger storage are unchanged.
