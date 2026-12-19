# TIPWars · Classic V0.9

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
- Actions use 2–5 hours and may use cash and energy. A four-hour work shift earns a variable wage around $100. Two-hour recovery restores 31 energy and reduces fatigue by 23.
- Daily automatic regeneration gives 34 energy and removes 13 fatigue. Random events create additional gain/loss and market opportunities.
- Repeat gains diminish as skills approach 99. Fatigue reduces training efficiency and tournament readiness.
- Golf rating combines Stretch 14%, Strength 21%, Swing 35%, Skill 30%; plus balance, form, confidence and equipment, minus fatigue and low energy.
- Championship scoring simulates 36 holes with seeded outcomes whose distribution depends on the final rating.

## V0.2 limitations and questions to test

All constants and probabilities are provisional. Compare whether rest, work, golf practice or lessons dominate. Check if 30 days take 10–15 minutes, whether decisions feel meaningful, and whether tournament score distributions reward development enough. V0.2 automatic events remain; V0.3 adds independent multi-option dilemmas. Only one local game is saved; there are no accounts, backend, real-money transactions, real-world activity data or ranked challenges. Reproducibility is not anti-cheat security; Weekly Challenge will require a server-verifiable shared seed and action-log rules.

No other Irish Par repositories or applications are used.

## V0.2 market rules

- The seeded day market quotes a normal price versus today's price; occasional discounts and demand spikes range wider than V0.1. Positive-cost deals and premium cash earnings of 15% or more appear in Offers.
- Paid activities and shifts have finite daily spots. Each booking consumes one spot, and the next day resets stock. Free mobility and recovery remain limited by time/energy rather than booking stock. Event discounts ensure at least one available spot.
- One rotating special development opportunity is guaranteed on day 1, then appears on ~58% of days; rotating special work opportunities appear on ~32% of days. These are one-slot opportunities and expire at the end of the day.
- Work shifts pay variable virtual wages. Special caddie/demo shifts trade training time for higher pay and modest development. No real transactions; V0.3 competition prizes are virtual campaign cash only.
- The offer list includes today's special opportunities and above-average value, whether or not the player can afford/book them right now. Inactive specials are hidden.
- V0.1 active campaigns migrate without reapplying events, preserving current resources, prior actions and today's original regular prices. V0.1 saves and personal bests remain separate; V0.2 tracks its own personal best. Market changes are provisional. Tournament scoring remains unchanged.
- The shared Weekly Challenge is not implemented. Before ranked competition, version-specific canonical rules, shared seeded tournament randomness and server-validated action logs will be needed.

## V0.3 — Decisions and Consequences

- The existing market schedule, prices, stock, activity catalogue and automatic events are unchanged. Independent seeded decisions are guaranteed on day 1, at two competition windows (days 6–10 and 18–22), and on about 32% of remaining days. Each decision resolves once or expires on End Day. Options may use resources and affect confidence, form, load or skill.
- Nine-hole competitions cost $45, 5h and 30 energy. Seeded scores depend on current rating; virtual prizes are $180 at par or better, $110 at +1 to +3, $55 at +4 to +6, otherwise zero. Results affect form and confidence. These are risk/reward opportunities, not a leaderboard.
- Training load builds from activity and decisions; recovery and mobility reduce it. Overnight recovery removes 6 load, plus 4 with 2+ unused hours. High load (65+) after overnight recovery creates a seeded risk of a two-day setback (6h/day instead of 8, lower gains, initial fatigue and energy penalty). Load above 40 reduces readiness; all load reduces training gains. Recovery can mitigate exposure, not immediately cancel a setback.
- Final tournament format and score distribution remain unchanged; rating now accounts for load and setbacks. Recap records choices, competition outcomes and setbacks. V0.3 has distinct personal bests; active V0.2 saves migrate with unchanged resources and market, starting with zero load and no decision history.
- Playtest whether invitations are tempting but not mandatory, whether workload and recovery feel meaningful, and whether the decision pacing remains suitable for a 10–15 minute campaign. All numbers are placeholders for tuning. Weekly Challenge remains future work.

## V0.4 — Golf Performance Engine

The 30-day market, choices, recovery and training economics are unchanged. Both competitive invitations (9 holes) and the final 36-hole championship use one staged golf model instead of relying on a single rating:

- Stretch contributes to swing stability and accuracy and reduces accumulated round strain; Strength contributes to driving distance, par-5 reach and endurance.
- Swing primarily improves fairways, approaches and penalty avoidance; Skill affects recovery shots, putting and scrambling.
- Confidence/form improve execution. Energy, fatigue, load and setbacks affect current playing strengths; simulated strain grows through the round and carries modestly into the second round. This does not mutate campaign resources.
- Each fictional hole has a par and difficulty. Seven independent random values per hole are derived from seed, event, day and hole, never from attributes or decisions. The same seed faces the same luck; different development alters the threshold outcomes. Score is the sum of long-game strokes, recovery shots, penalty strokes and putts; par-5 reach, chip-ins and scoring variation are modeled.
- Results include fairways, greens in regulation, scrambling, putts, penalties and detailed hole scores; the existing rating remains a summary rather than the sole score driver.
- V0.3 active campaigns migrate unchanged (including prior competition results, decisions and setbacks); new competitions and the final use V0.4. Old personal bests remain stored separately. All probabilities and scoring balance are provisional; this is a fictional strategy model, not a real-life handicap estimate.

## V0.5 — Balance and replayability
- Keep V0.4 market prices, offers, events, decision schedules and 30-day format. Repeated training of an individual dimension in the same day now gives diminishing returns, including mentor sessions. Actual projected rounded gains are shown in the market. Repeated rest still restores energy and removes fatigue/load but earns confidence only once per day.
- Course experience accumulates from nine-hole practice and competitive rounds (1.5 for competition), capped at 12. It modestly improves championship accuracy and touch independently of training attributes. Experience is derived from existing logs, including migrated saves.
- Recalibrated GIR, putting, penalties and mental effects. Seeded hole random draws remain fixed; the thresholds have changed. Scores are not comparable with earlier versions.
- V0.5 personal best and last 20 campaign records are local to this device; replay the same seed and golfer, compare with a previous best for that seed/profile, or start a fresh campaign. Reloading completed results does not duplicate records.
- Active V0.4 saves migrate without losing resources or previous actions; new rules apply from migration onward. Older personal bests remain separate.
- Run `npm run balance -- 40` for a reproducible offline playtest with eight heuristic strategies across starting profiles. The policies are not optimal players; their results guide tuning but do not establish perfect balance. Test on mobile and compare human choices before weekly competition.

## V0.6 — Gameplay Experience
Based on a human mobile playtest (~10 minutes, 142 strokes / -2 on seed mxqppt85-71228).
- Presentation only: engine.js, scoring, market, event schedules and economic constants remain exactly V0.5. Continue using the existing V0.5 save, personal best and history keys; completed scores remain comparable and active campaigns resume.
- Decision panels open by default on decision days; unavailable options retain their consequence descriptions and have a separate affordability explanation. Changes from the last action are calculated from actual before/after state, not estimated gains.
- Compact campaign progress in the golfer card: original profile versus current dimensions, rating history and readiness hints. End-of-day history is taken from the engine's existing logs.
- At day 30, the engine runs the same 36-hole simulation once. The UI reveals the first 18 holes, then the remaining round and full result; reload preserves the reveal stage. No new resources, choices or RNG between rounds. Previously completed campaigns show their full result immediately.
- Scoring breakdown reconciles par and actual strokes from the stored holes; mobile replay controls are more compact. This is not a new rules version or scoring reset. No weekly leaderboard or backend.

### V0.6.1 — Development clarity
The four golfer tiles now show cumulative growth and their primary playing strength (not an exclusive relationship). Tap a dimension to filter the existing market across all locations. On a seeded development-boost day, the event links to the qualifying activities and the market explicitly labels the boosted dimension; projected gains already include that bonus. The market, simulator, existing offers filter and save keys remain unchanged. Separate playing-strength and last-action menus were removed from the daily screen; progress history remains optional and the footer still reports the most recent action.

### V0.6.2 — Compact golfer card
Removed the duplicate daily campaign-progress accordion. Rating now displays the signed change since campaign start beside its current value; the four tiles retain dimension gains. The full development timeline stays in the championship recap. No engine or market changes, no save reset.

## V0.7 — Championship Readiness
- Presentation only. Days 24–30 include a compact readiness readout with opening and closing hole strain from the existing golf profile, current condition flags and a shortcut to Home recovery options. The readiness labels (below 10, 10–19.9, 20+ opening strain) are descriptive UI thresholds, not changes to the scoring engine. The final day has no overnight recovery before the tournament.
- Continue the existing separate round reveal, now with observed round-one strain. Final results reconcile approach, recovery, putts and penalties for each round and show greens, scrambling and strain. The breakdown is descriptive, not a causal estimate of strokes lost to fatigue.
- Compare the previous completed campaign (including different seeds with an explicit caveat), retain same-seed best comparisons, and replay recent campaigns directly from results. New archive entries include final condition and round scores; older local entries still work with missing metrics shown as dashes. History remains bounded to 20 completed attempts.
- No change to engine.js, market, random draws, campaign length, V0.5 save keys or personal bests. No backend or accounts. The existing offline balance script is used for playtesting without tuning the rules.

## V0.8 — Strategy & Game Balance
- New campaigns use rules V0.8. The previous rules V0.5 engine is frozen in `engine-v05.js`, so existing active and completed campaigns retain their exact rules and outcomes. A replay from an older result starts a fresh V0.8 campaign with the same seed/profile, explicitly labeled. Old personal bests are retained separately. Campaign archive comparisons flag differing rules versions; same-seed best comparisons require the same rules version.
- Market prices, stock, activity times/energy costs, events, dilemma schedules and tournament format are unchanged. Strength Training adds 0.9 base Stretch to its existing Strength gains. Mobility still develops Stretch freely but removes 2 rather than 4 training load.
- Development preview and execution use the same gain calculation: original same-day repetition penalty plus a preceding-three-day repetition factor (12% denominator per dimension exposure, 65% floor), including mentor sessions. Energy below 50 progressively reduces training efficiency.
- Positive confidence gains taper above 55; losses are not attenuated. Recovery grants confidence once per day only if fatigue ≥15, energy ≤65 or load ≥20. Overnight confidence and form drift toward 55 and 45, respectively. Competition feedback shows actual capped confidence/form changes.
- Overnight energy recovery is 38 plus up to 8 from unused hours; no overnight recovery on Day 30. Low energy has a slightly higher effect on playing strain. Competition experience increases from 1.5 to 2.5, with modestly stronger accuracy/touch effects from all course experience. Competition fees, fatigue, load and prizes are unchanged; results affect form/confidence more noticeably.
- Golf still uses identical per-hole random draws for a given seed, day and scope. No artificial cap on lucky or unlucky rounds. Core score arithmetic and hole templates are unchanged. Ratings and scores across rules versions are not directly comparable. The mobile styling and layout remain unchanged.
- Run `node scripts/compare-balance.mjs 80` for paired heuristic playtests across eight strategies and 80 matched seed/profile combinations each, comparing both rules versions. This is a calibration aid, not proof of no optimal strategy.

## V0.9 — Opportunity & Anticipation

V0.9 is an additive planning layer over the unchanged V0.8 engine. The original
market, events, competitions, training, recovery and golf formulas are retained.
Two competition notices appear three days ahead. Three selected existing market
offers (when available) are announced two days ahead, with actual seeded prices,
time and energy requirements. Nothing is reserved; the player still needs
resources to act on the day. The rest of the market remains unpredictable.

Two visits on separate days in one training route (Academy, Range, Short Game
Area or Course) can earn a one-slot follow-up invitation 2–4 days later. At most
two invitations per campaign, never overlapping an active invitation or replacing
an original market slot. Follow-ups use existing activity definitions and accounting;
their provisional prices are $100 Masterclass, $48 Launch Monitor, $52 Putting Lab,
and $32 Twilight Nine. Notices appear in the existing event panel, and the
market labels earned invitations. The existing results recap counts opportunities
taken and missed. These are playtest parameters, not validated balance targets.

Rules V0.9 has its own personal best; previous V0.8 and V0.5 active and completed
saves retain their original rules and records. Replaying older seeds starts under
the latest rules, and cross-version comparisons are labelled accordingly.

## V0.10 — Campaign Variety & Strategic Identity

- The same seed now determines one of four campaign circumstances (independent of the chosen golfer): Open schedule, Tight budget (−$110/+20 energy), Busy schedule (+$150; −2 hours on days 5, 12, 19, 26), Heavy legs (+$80/+12 fatigue/+30 initial load). Adjustments are applied to the existing day-one state; energy/fatigue remain bounded. Busy commitments stack with setbacks. The upcoming commitment is shown two days ahead.
- Accepting an eligible sponsor request can earn a one-time optional $125 demo shift 3–5 days later (4h/20 energy). The offer is previewed before accepting, announced afterwards, and added only on a free day without replacing a seeded market slot. No automatic reward or obligation to attend; the original activity accounting applies. Other existing opportunities continue unchanged.
- Current announced offers show affordability and remaining cash/time if taken; upcoming offers show cash shortfall and known busy-day hours. End-of-campaign time allocation describes actual strategy, rather than granting a bonus or telling players what to do. Training load is explicitly distinguished from fatigue and energy.
- V0.8 golf simulation, original catalogue, daily market schedule, and CSS layout are unchanged. V0.5/V0.8/V0.9 saved games continue under their original rules; new replays use V0.10 and a separate personal best. Comparisons across rules versions remain descriptive, not controlled.
- All circumstance adjustments and referral terms are provisional: playtest whether the different starts alter meaningful choices rather than merely difficulty, whether the sponsor arc feels worthwhile, and whether high load is understandable before the championship. Weekly Challenge still deferred.

### V0.11 — Weekly Challenge Prototype

- Separate Weekly Challenge lobby, with the Classic campaign, personal best and history retained.
- One global UTC week (Monday 00:00 to Monday 00:00), seed `tipwars-weekly-v1-YYYY-MM-DD`, fixed Balanced Amateur, V0.10 rules and seed-derived starting circumstances. Every device gets the same starting scenario; player choices can change subsequent earned opportunities.
- One device-local official attempt per week, resumable but not restartable. Unlimited separate practice runs; practice best is separate. A campaign completed after the deadline is unranked. Completion is recorded at Play Round 1, not at final reveal.
- Replay receipts contain the ordered decisions, activities and day advances; `verifyReceipt` replays them using the unchanged rules and checks the resulting score. Receipts do not authenticate a player or device clock.
- This is a browser-only prototype: no shared leaderboard, accounts, server clock, cross-device attempt prevention or tamper-proof ranking. Clearing local storage removes its attempt history. The Classic engine, development market, score simulation and stylesheet are unchanged.

### V0.11.1 — Homepage & Navigation

- Compact Weekly Challenge and Classic Mode cards; the Classic golfer selector and optional seed sit on a separate setup screen.
- Home is a non-destructive pause screen. Resume controls reflect existing saved campaigns, including a championship awaiting its final reveal. Starting or replaying a Classic campaign prompts before replacing unfinished progress.
- My Campaigns combines Classic history with saved weekly official/practice attempts and practice bests. How to Play explains the existing rules.
- Navigation state is saved on the device; refresh resumes the current screen or game. Existing pre-V0.11.1 Classic saves remain accessible from Home.
- No changes to rules, market, scoring, weekly eligibility or the gameplay layout; new CSS is scoped to menu screens.

## V0.12 — Shared Weekly Leaderboard

Classic, the development market, the V0.10 gameplay rules and the gameplay screen layout are unchanged. Weekly official competition now uses a separate server-authoritative API. Local prototype attempts and practice are explicitly unranked.

### Deploy the isolated API (required for cross-device testing)

GitHub Pages serves the browser UI, not the API. The browser expects
`https://theirishpar.com/TIPWars/api/weekly`. This is a new endpoint, not the Daily Challenge API.
Until it is deployed and reachable, Pages displays an unavailable status and permits practice only.

1. On the hosting account, create an isolated Node.js 20+ application mounted at
   `/TIPWars/api/weekly` (or route that URL to the application). Copy
   `package.json`, `server/` and `src/` into its application directory.
   There are no external npm dependencies. Entry point: `server/index.js`.
2. Set `TIPWARS_DATA_DIR` to a **private, persistent, non-public** directory writable by
   the application; do not put it in GitHub, the public HTML directory or any static artifact.
   Run **one process** only; atomic file replacement is not a multi-process database lock.
   Configure HTTPS and the host's supplied PORT. Back up the private data file.
3. Verify GET `/TIPWars/api/weekly` returns JSON with `current`, `definition` and
   `entries`. The API permits browser requests from the existing GitHub Pages origin,
   theirishpar.com and www.theirishpar.com. Do not set a permissive wildcard origin.
4. On Pages, start an official attempt on two different browsers/devices, play through
   to Day 30, and refresh the leaderboard from a third browser. Both scores should appear.
   Check pause/resume, duplicate prevention, and practice exclusion.

The service creates one official attempt per browser-generated guest identity per week,
records each action and computes the score from the unchanged rules. Server time controls the weekly rollover and deadline. See V0.12.1 below. Scores are ranked lowest first with shared positions for ties.
Last week's board remains readable. No emails or passwords are collected. Names are public.
This guest prototype does **not** prevent a person from creating multiple browser identities,
using automation or inspecting deterministic rules. Strong person-level eligibility would require
authentication and a stronger abuse-control strategy. The JSON single-process store is for
limited testing; move to a transactional database and add rate limits before public promotion.

## V0.12.1 — Weekly Challenge Identity & Timing

- Homepage explains the 30 virtual days and approximately 15-minute play time.
- Weekly Challenge emphasizes equal starting conditions, one official campaign and one shared leaderboard.
- Official competition runs Sunday 6 PM to Sunday 6 PM in America/New_York; the exact cutoff is exclusive and automatically adjusts to EST or EDT. New challenges open immediately at the cutoff.
- Monday-date challenge IDs and deterministic seeds are unchanged. The display labels the Monday–Sunday competition week. Earlier local prototype scores remain unranked.
- Deploy the V0.12.1 server files (including src/weekly.js) before testing the shared board. The client rejects older server schedules. Classic, market, scoring rules and saved campaigns are unchanged.

## V0.12.2 — Graphite & Gold palette test

- Presentation-only colour trial: graphite surfaces, white text, gold branding and actions. Green is reserved for positive feedback, copper for warnings.
- Layout, game rules, market, championship, weekly deadline, shared leaderboard and save formats are unchanged.

## V0.13 — Campaign Intelligence
The final screen now shows observed condition, championship performance and time allocation, followed by one suggested replay experiment. Replay controls are immediately after insights, with the full score breakdown, comparison, development and campaign history retained in expandable sections. Suggestions are presentation-only heuristics, not predicted strokes or a new gameplay rule. Weekly players are directed to Classic or unranked practice for experiments. Rules, market, official leaderboard and palette are unchanged.

### V0.14 — Championship Conditions & Intelligence
New Classic campaigns and Weekly Challenges from the week of December 14, 2026 use Rules V0.14. Five fictional championship profiles and three seeded reports (days 8, 16, 24) reveal playing demands in stages. These never consume time or cash. Reports are fixed by seed, independent of the training market. Conditions are a stylized pressure modifier on existing playing strengths, not a new weather/physics simulation. In the 36-hole championship only, each relevant strength is adjusted around a neutral reference of 75 by a capped demand factor (maximum 1.25 × 0.65); power pressure is omitted on par 3s. Training, club competitions, rating, strain, random draw keys, and V0.10 saves remain unchanged. New rules have a separate personal best and weekly save namespace; older same-week test attempts remain in local storage but are not eligible for the new board. Server verifies the same new rules and keeps version-specific attempts separate. Sunday 6 PM ET remains the cutoff. Deploy the updated server bundle before connecting ranked play; older server definitions are rejected.

### V0.15 — TIP Says (presentation update)
TIP is the campaign adviser, with short observations based on the current golfer, disclosed reports, market notices and readiness. Championship reports are collapsed on each new day, with new-report notices on days 1, 8, 16 and 24. Expanded reports retain the existing demand shortcuts and all revealed information; no unrevealed data is shown. TIP also comments on the stored championship round results without attributing score changes to a single cause. The V0.14 engine, market, shared weekly protocol, rules version and existing save format are unchanged.

### V0.15.1 — Classic golfer selection
All four existing starting profiles are shown as selectable cards with their actual base attributes, cash and confidence. Campaign circumstances remain undisclosed until play starts; cash and condition may vary. The seed option, saved-campaign replacement confirmation and V0.14 rules remain unchanged.

### V0.16 — Player Agency & Strategic Decisions
Golfer attribute tiles and championship demand levels are now read-only. Intelligence, daily events and readiness no longer contain targeted training filters or jumps into the market. Players choose locations, All or Offers themselves; activity descriptions, gains, prices and existing event boosts remain visible. TIP observes the conditions and trade-offs rather than selecting a weak high-demand strength to train; seeded report text describes course conditions without prescribing an action. Post-championship replay experiments remain. Rules V0.14, market, seeded conditions, saved games and weekly protocol are unchanged; this is a presentation-only experiment before considering additional external variables.

### V0.17 — Strategic Balance
TIP delivers one-time modal championship briefings on days 1, 8, 16 and 24. Dismissing a briefing removes it from gameplay and remembers the acknowledgement locally per attempt. Course observations remain in the completed campaign archive. No demand matrix or training shortcuts during preparation. New Rules V0.17 campaigns charge fixed $8 mobility and $12 dedicated Recovery Session fees; overnight recovery remains free. Existing V0.14 and earlier saves retain their prices and rules. All other market rates, training effects and scoring remain unchanged. The current December 14 test week uses V0.17 immediately by request, because ranked play is not yet deployed. Prior V0.14 weekly test data stays in its old local namespace but is not read as an active V0.17 attempt. Sunday 6 PM ET remains the cutoff. Deploy the updated server before using the new weekly schedule.

### V0.17.1 — Development Market
Paid development activities display by current daily price, low to high, in All, location filters and Offers. Special and value tags remain visible without priority sorting. Income activities are grouped under Earn Cash, highest pay first. UI only; Rules V0.17, existing saves and Weekly Challenge mechanics are unchanged.

### V0.17.2 — TIP & daily information
Upcoming notices live once in TIP Says, with full terms and a trade-off observation rather than repeated names or dates. Quiet advice is hidden. Daily events remain separate; cash events show their signed amount. The sticky resource panel stays for market decisions, and the bottom bar no longer repeats hours left. Championship briefings and Rules V0.17 remain unchanged.

### V0.17.3 — Championship scorecard
Completed campaigns show a traditional four-nine scorecard with round totals, conventional score symbols, putts, GIR, scrambling and penalties. The second round uses course hole numbers 1–18 again. Decision history is chronological and combines announced competition notices with the corresponding decision. Final attributes are only repeated where comparisons require them; on-course recovery is labelled recovery shots. Presentation only; Rules V0.17, saved results, and gameplay are unchanged.

## V0.18 — Championship Identity
New Classic campaigns now use five fictional 18-hole layouts (each par 72,
with four par 3s and four par 5s), repeated over two rounds. Long approaches,
narrow landings, challenging surrounds, demanding greens and exposed terrain
change specific scoring probabilities. Course selection and TIP's reports are
still seeded; the daily market, preparation effects, training strain and club
competitions are unchanged. TIP's briefings remain milestone-only observations;
the final intelligence archive includes the full layout. Old campaigns and the
existing Weekly Challenge retain their original rules and best-score records.

Run `node scripts/championship-balance.mjs 40` for matched-policy comparisons
and a 2,000-seed marginal-attribute sensitivity check. These are simulator
diagnostics, not predicted real golf scores or optimal human training plans.

## V0.19 — Changing Conditions and Market Access

Classic adds five independently seeded market events over the 30-day campaign:
two facility closures, two discounted openings and one extra paid-shift day.
Closures remove regular bookings but honor earned reservations; they never
replace announced opportunities or competition days. Offers add one place.
TIP reports today's market changes once in the daily adviser; the final report
archives the events and whether openings were used.

Championship intelligence still arrives on days 1, 8, 16 and 24. Day 16 is a
provisional forecast; day 24 confirms each round. Course surface and weather
modify the existing per-hole probabilities; both rounds use the same layout and
seven seeded draws per hole. Training gains, rating, starting resources,
recovery pricing and market ordering are unchanged. Existing saves and same-seed
replays retain their original rules; official Weekly remains on V0.17.

Run `npm test` and `node scripts/conditions-balance.mjs 40` for regression and
matched-seed policy testing.

## V0.20 — Specialist preparation

Classic golfers can choose an optional focus within Range Practice (distance
control or ball-flight control), Short Game Practice (greenside recovery or
putting pace), and Play Nine Holes (uneven lies). Each uses the same booking,
money, time, energy and other session effects, but retains 65% of normal
attribute gains, rounded to one decimal. Specialist experience accumulates to
12 per focus; fatigue, load, low energy and repeated focus reduce gains.
The specialty is not a rating bonus. It influences relevant championship
shot probabilities, with stronger effects on matching holes or conditions.

TIP still reports observations rather than recommending activities. The player
can review specialist progress under Your Golfer and the completed campaign.
Ordinary play retains V0.19 outcomes, including the external market and weather.
Past saves, their same-seed replays and official Weekly keep their original
rules.

Tests: `npm test` and `node scripts/specialist-balance.mjs 60`.
The latter compares five simple policies across 60 matched seeds and profiles
(300 campaigns). With a common preference for eligible practice sessions,
mean scores relative to par were +4.88 ordinary, +4.75 course-focused, +5.33
putting-only, +3.80 diversified, +3.43 every eligible session. Course-focused
preparation beat the broad policy on the Short Game Test by 1.72 strokes,
but did not do so on every course. These are heuristic results, not optimal
play or proof of final balance.

## V0.21 — Standard vs specialist trade-offs

New Classic sessions retain the standard choice (100% of general gains) and
offer an explicit specialist alternative within each eligible activity.
Focused sessions cost the current market price plus $8 and use one additional
hour. They retain 65% of normal attribute gains, share the same inventory
and energy, and accumulate the same capped specialist experience as V0.20.
The premium is checked before booking, included in the actual action ledger,
and excluded from the parent-session discount calculation. The market still
sorts by standard prices, lowest first.

V0.21 increases the relevant shot effects for distance on long/soft/wet
holes, flight on narrow/crosswind holes, recovery in difficult surrounds,
and uneven lies on exposed holes. Pace is concentrated on demanding and
fast greens. Off-target skills no longer receive incidental bonuses on
unrelated holes; there is no artificial negative skill modifier. The
opportunity cost (foregone general development, money and time) can make
the wrong specialty worse than standard practice. TIP remains observational.
V0.20 and earlier replays and the V0.17 Weekly Challenge are unchanged.

Reproducible checks:
- `npm test`: 100 tests, including pricing, shared inventory, legacy
  equivalence, UI navigation and relevant/non-relevant shot modifiers.
- `node scripts/specialist-fit.mjs 200`: controlled late-campaign comparison
  (200 seeds per course/conditions cohort, four matched standard vs focused
  sessions). Firm-green Short Game Test: V0.21 distance +0.52 strokes,
  pace -0.81. Soft-fairway Long Track: distance -2.04, pace -0.04.
- `node scripts/specialist-tradeoff.mjs 6`: matched heuristic campaigns
  across 120 seeds, all five courses and four starting profiles.
- `node scripts/specialist-tradeoff.mjs 15 limited`: independent 300 seeds,
  four policies, capped at six focused bookings. Relative to standard:
  report-aware +0.15 strokes, mismatched +1.77, blind +1.29. The report-aware
  strategy is near parity, not a guaranteed improvement. These heuristic
  policies deliberately favor eligible parent sessions to expose trade-offs;
  they are not optimal play.

## V0.22 — Campaign intelligence and specialist review

UI-only release; Classic remains Rules V0.21 and Weekly remains Rules V0.17.
The final specialist report now counts eligible holes per round for each skill
using the actual course and final weather/surface and the existing specialist
layout modifiers. These counts describe potential applicability, not strokes saved.
For V0.21 completed campaigns with specialist sessions, the report reproduces
the saved scorecard and then reruns it with only the specialist scoring effects
removed. Final attributes, condition, course, and seeded draws are held fixed;
this is not a standard-practice replay or a net cost/benefit estimate.
The actual scorecard is never changed. TIP's final review connects resource
investment with course fit and observed play. The local comparison archive
records championship, surface, weather, specialist investment, booked hours
and positive booking/decision spend (excluding incidental expenses), remaining
cash and performance metrics; missing older records display a dash.

## V0.23 — Course experience balance

New Classic campaigns double the course experience coefficients in the
championship playing profile: accuracy +0.90, touch +0.70 per experience
point (formerly +0.45 and +0.35). At the unchanged 12-point cap, this
contributes up to 10.8 accuracy and 8.4 touch before clamping and course
conditions. XP acquisition, rating, training, pricing, club competitions,
specialties, external markets and seeded championship draws are unchanged.
Prior Classic saves and same-seed replays retain their rules; V0.23 has a
separate personal best. Weekly remains Rules V0.17.

Reproduce the balance study with
`node scripts/course-experience-balance.mjs 5` (optional shard index and
shard count arguments). 100 seed/profile combinations, five seeds per
course/profile cell, eight heuristic strategies, both V0.21 and V0.23:
1,600 full campaigns. Lower scores are better.

| Strategy | V0.21 | V0.23 | Mean course XP |
| --- | ---: | ---: | ---: |
| Cheapest available paid activity | 187.20 | 187.20 | 0.00 |
| Most expensive available paid activity | 167.56 | 165.44 | 7.06 |
| Balanced | 144.61 | 143.94 | 2.63 |
| Report-aware | 144.80 | 143.69 | 5.63 |
| Report-aware, moderate course emphasis | 146.02 | 143.72 | 10.64 |
| Course-first | 153.76 | 150.72 | 12.00 |
| Report-aware, targeted specialists | 144.47 | 143.28 | 5.63 |
| Report-aware, blind specialists | 144.13 | 142.88 | 5.60 |

All paired policies had identical resource, training, rating and specialist
outcomes. The moderate course emphasis was near parity with balanced
preparation; the course-first strategy remained considerably worse. In
the Short Game Test cohort, moderate course emphasis averaged 141.15
versus 142.50 balanced. The blind specialist policy booked more specialist
sessions (1.66 vs 0.44 per campaign); its marginal lead does not establish
that mismatched specialists are beneficial. All strategies are heuristics,
not optimized play; cross-policy differences include resource allocation.
The actual implementation applies the multiplier before rounding/clamping,
unlike the earlier approximate rescoring exercise.

## V0.23.1 — Homepage navigation

Classic Mode is the primary landing-page card and gold action, with the
current campaign or personal best visible. Weekly Challenge follows as
the secondary competitive mode; entry remains unrestricted and its lobby,
deadline, official and practice flows are unchanged. My Campaigns and
How to Play remain available. This is a UI-only release; Classic rules
remain V0.23, Weekly rules remain V0.17, and existing saves retain their
original rules.

## V0.23.2 — Compact Classic setup

Reduced mobile setup spacing and removed redundant introductory copy. All
four selectable golfer profiles, stats, base cash and confidence remain
visible. Start Campaign now precedes a compact optional seed disclosure,
so expanding the seed does not push the primary action down. No rules,
profile values, scoring, Weekly Challenge or save formats changed.

## V0.23.3 — Compact homepage

Condensed the home introduction and mode descriptions, tightened home-only
spacing, and retained safe-area padding and full-size touch targets. Classic
Mode remains the primary gold action. Weekly Challenge, deadlines, campaign
history and How to Play remain accessible, with all navigation and saves
unchanged. No gameplay or rules changes.

## V0.23.4 — Player guide and Weekly Challenge clarity

Reorganized How to Play around modes, daily resources, development,
condition, TIP briefings and the championship. The home and weekly lobby
now explain that competitors share starting resources and the same
championship; choices can produce different earned opportunities.
UI only: no changes to rules, scoring, saves or official attempt handling.

## V0.24 — Training consolidation

New Classic campaigns now reward ordered learning. Private lessons, scoring
clinics, masterclasses, launch monitor and putting lab sessions establish
a pending swing and/or short-game coaching topic. Relevant ordinary or
specialist range/short-game practice within five days reinforces it once.
Recent practice can then be applied on a nine-hole or twilight round within
four days, once per topic. Recovery does not remove pending work, although
days continue to pass. New coaching supersedes previous rehearsal.

For the relevant foundation, coaching delivers 85% of its usual rounded
gain (65% if the previous coaching remains unreinforced); reinforcement and
course application each deliver 135% of their normal rounded gain, capped
at the ordinary attribute limit. Other gains, training load, session prices,
time, energy, market availability, focus premium and focused skill points
are unchanged. These modifiers apply to market sessions only, not mentor
decisions or competitions. No new RNG draw, championship scoring formula
or course-experience modifier is introduced. Progress is derived from the
existing ordered action ledger. A final Training consolidation panel reports
completed steps, not attributed strokes saved. No live optimal-order filter.
Older Classic saves/replays keep their original rules; Weekly remains V0.17.

### Play tests

- `node scripts/consolidation-order.mjs 200` and
  `node scripts/consolidation-order.mjs 200 short`: 200 paired seeds each,
  three identical sessions reordered, two rules versions, 2,400 simulated
  championships in controlled late-campaign fixtures. Swing forward vs reverse
  averaged 156.915 vs 157.455 (V0.24); short game 156.490 vs 157.095.
  The equivalent V0.23 differences were 0.225 and 0.220 strokes.
  Costs were identical within each sequence ($157 swing, $142 short game).
- `node scripts/consolidation-balance.mjs 5`: 100 matched seeds stratified by
  five championships and four starting profiles, seven heuristic plans and
  two versions (1,400 full campaigns). Lower is better.

| Strategy | V0.23 | V0.24 |
|---|---:|---:|
| Cheapest available | 187.20 | 187.20 |
| Most expensive available | 165.44 | 167.75 |
| Balanced | 143.94 | 149.85 |
| Course-aware adaptive | 143.69 | 148.84 |
| Course first | 150.72 | 150.73 |
| Sequence-aware adaptive | 146.20 | 145.50 |
| Adaptive with blind specialists | 142.88 | 148.70 |

Sequence-aware adaptive averaged 3.34 fewer strokes than ordinary adaptive
in V0.24, with improvement in each course stratum (2.10–4.25 strokes).
It reinforced 9.49 coaching topics and applied 5.35 practice topics per
campaign on average. These are heuristic-policy comparisons, not optimal
strategies or controlled cost comparisons; the ordering-only fixtures isolate
order more closely. The large drop for coaching-heavy unsequenced policies
is a tuning risk to monitor; avoid further penalties until human playtesting.

## V0.25 — Competition readiness and periodisation

Classic now separates development (the existing four attributes and rating) from
competitive sharpness (recent golf work). Sharpness affects championship accuracy
and touch, not the underlying attributes, rating, physical strain, resources,
specialty progression, or club competition outcomes. No new random draws or
required calendar phases. Recent golf work has a seven-day rolling window, with
daily capped contributions and age decay; course play contributes most, practice
next and coaching less. Full rest can restore condition while allowing sharpness
to fade. Late overtraining may build sharpness but still incurs the established
strain penalty. The final-week readiness panel and campaign insights show
sharpness separately; prior campaigns and personal bests retain their own rules.
Weekly Challenge remains pinned to its existing rules.

### Matched policy playtests

100 seeds distributed across five championships and four starting profiles (five
per combination), five policies, two rules versions: 1,000 complete campaigns.
All policies use the same available market/decisions, and paired versions use the
same choices and seed. Run `node scripts/readiness-balance.mjs 5` to reproduce.

| Policy | V0.24 score | V0.25 score | V0.25 sharpness | V0.25 energy | V0.25 load |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ordinary adaptive sequence | 145.50 | 146.42 | 47.26 | 88.15 | 0.00 |
| Taper with recent golf practice | 144.35 | 143.45 | 77.93 | 89.40 | 0.00 |
| Recovery-only final six days | 149.44 | 152.07 | 27.62 | 100.00 | 0.00 |
| Moderate late push | 146.90 | 147.36 | 55.53 | 83.79 | 6.18 |
| Extreme late push without recovery | 178.80 | 178.72 | 61.85 | 11.85 | 84.34 |

The taper beats the ordinary sequence by 2.97 strokes on average in V0.25
(74 wins, 14 ties, 12 losses), compared with 1.15 in V0.24. Taper leads in all
five course averages. These are heuristic playtest policies, not optimal
strategies. The extreme push result is primarily existing condition/strain, not
a new direct penalty. All 113 regression tests passed.

## V0.25.1 — TIP 2027 Competition design alignment

Presentation-only patch against the 2027 Strategic Product Plan, Brand &
Product Design System, Visual Brand Guide, Technical Design Reference and
Design Compliance Checklist. The home endorsement uses the original TIP
Crest on a white field, TIP Games positioning and the approved TIPWars
descriptor. Classic remains the primary entry. The Competition theme's
semantic tokens live in `src/tip-design-v1.0.0.css` and are used by the
existing styles, with a shared control treatment, focus states and minimum
48px button targets. Help distinguishes device-local Classic/practice from
server-verified official play and explains simulated development/readiness.

Documented incremental decisions: keep the TIPWars wordmark, existing
scorecard and dense mobile profile/market/stat labels (including smaller
numeric labels), rather than imposing a portfolio-wide layout. Preserve
horizontal scorecard scrolling and allow vertical scrolling when a short
viewport or larger text requires it. Keep legacy secondary surface/track
colours where they distinguish data and controls. Inter is preferred when
available, with a system-font fallback; no external font dependency added.

Rules remain V0.25 for Classic and the existing pinned V0.17 for Weekly;
no engine, random draws, save keys, weekly API, or scoring changes. Local
regression suite: 113/113. The 1,000-campaign matched readiness study
(`node scripts/readiness-balance.mjs 5`) produced byte-identical output
before and after. Browser layout and assistive-technology validation are
separate checks; the local browser binary was not available for this release.

## V0.25.2 — Product crest identity

Supersedes the V0.25.1 full-crest treatment. The full original crest remains
the website's anchor mark; product interfaces use the shared shield contour
as a transparent, single-colour outline, without the inner lettering or tee.
TIPWars uses its Competition gold via the semantic primary-action token.
A reusable outline is used for the home endorsement and compact internal
headers. Product wordmark, hierarchy, and all game rules remain unchanged.
This is the approved product-specific brand direction for the next revision
of the portfolio design system.

## V0.25.4 — Shared product header

Aligns the header layout with TIP7 and TIP9: left-aligned product crest and
wordmark, subtitle, divider, then the TIP Games pillar and introduction.
Internal headers use the same product lockup with existing navigation and
mode/version indicators. Competition colours, game rules and saves are unchanged.

Design System: **1.1.0** (Competition theme). UI release 0.25.4; simulation rules remain V0.25. See [design alignment assessment](docs/design-system-v1.1.md).

### TIPCore Activity Status 1.1.0 (TIPCore 0.1.7)
Classic and current Weekly practice use existing device saves. A server-confirmed active official attempt is represented only by a local, expiring receipt bound to the existing identity; the direct Resume route performs the original read-only resume request, never start. Sunday 6 PM ET expiry follows the existing Weekly definition. Completed or invalid saves do not advertise. If more than one mode is available the last selected valid activity wins, with fallback to another valid activity. No gameplay, rules, leaderboards, or save format changes. The Clubhouse normal launcher uses home=1; ordinary TIPWars root retains the existing last-screen behavior.
