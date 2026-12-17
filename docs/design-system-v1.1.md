# TIPWars · Design System 1.1.0 implementation assessment
17 December 2026 | TIP Games · Play the Game | Competition | UI 0.25.4 | Rules 0.25.0 (unchanged) | Playable Preview only.

## Baseline and scope
Baseline main: 02fb33cb90fc1df868877b30c3004a5281a0621c (UI 0.25.3). Governing references reviewed: 2027 Strategic Product Plan, Brand & Product Design System, Visual Brand Guide, Technical Design Reference and Design Compliance Checklist, V1.1.
Reference source: TIP7 e4867caa547a927e6fc972c89438ffb65907eb04; TIP9 4dd43cb6406fbfa8688e3613b65188a9a14c4632; TIPCoach 359a274a6a14ffd7c30fc5673a676391ec3ce7c6; all four deployed previews. The exact shared shell CSS is copied from TIP7, not remotely loaded. Outline crest path unchanged. Approved full-colour raster files copied byte-for-byte and verified against technical reference hashes. Social card uses original crest, charcoal and canonical name.
Existing strengths: semantic Competition palette, local save architecture, standard/weekly modes, readable scorecard, clear simulation disclaimer. Changed: normal header on home/setup/help/history/weekly/results, product menu, naming, metadata, identity assets, gutters, footer. No accounts, new runtime dependencies, storage migrations, manifest or service worker. Active day and round reveal retain compact header; analytics retain width up to 920px. Local Home/Back remain distinct from product navigation. Draft confirmation prevents losing unstarted profile/seed/name edits.
 
## Header comparison (CSS pixels)
Live measurements of all four published previews at identical 1363×936 viewport, after deployment. All values below were observed.
| Component | TIPCoach observed | TIP7 observed | TIP9 observed | TIPWars observed |
|---|---:|---:|---:|---:|
| Row width × height | 560×64 | 560×64 | 560×64 | 560×64 |
| Crest slot | 36×36 | 36×36 | 36×36 | 36×36 |
| Title size / weight | 20 / 800 | 20 / 800 | 20 / 800 | 20 / 800 |
| Descriptor size | 12 | 12 | 12 | 12 |
| Menu target | 48×48 | 48×48 | 48×48 | 48×48 |
| Crest left / top | 417.5 / 13.5 | 417.5 / 13.5 | 417.5 / 13.5 | 417.5 / 13.5 |
| Title left / top | 461.5 / 10.5 | 461.5 / 10.5 | 461.5 / 10.5 | 461.5 / 10.5 |
| Menu left / top | 897.5 / 7.5 | 897.5 / 7.5 | 897.5 / 7.5 | 897.5 / 7.5 |
Reference theme Development; target Competition. User-facing game title now TIPWars, descriptor Golf Strategy Simulation.

## Regression evidence
Baseline 113/113 tests passed. Updated existing 113/113 passed; plus three design tests. Readiness balance script repeated on 100 seeds/profile/course combinations, 5 plans across V0.24 and V0.25 = 1,000 simulated campaigns each run. Full NDJSON output byte-identical: SHA-256 6aac249c7953a0876a0aa96215d09528723b7b9bfe3866f21fdb020aa7a09184. All engine, server, weekly and storage schema modules unchanged; UI version only in experience.js. Navigation integration traverses complete Classic and simulated server official weekly paths, round reveal, replay, save history, practice separation and same-seed rules. No new real official attempt created.
Browser CI completed successfully: [Actions run 50163125939](https://github.com/GavinOLearyGH/TIPWars/actions/runs/50163125939), deployed commit `86248b563c75b188f47cc15e52602b2df1a78dd5`. Screenshot artifact: `design-v11-browser-evidence`. All 32 page/viewport checks passed. Normal header dimensions, no horizontal document overflow, menu open/close and Escape focus return, scorecard rendering and no page JS errors verified in Chromium. The initial CI runner was incompatible with pinned Playwright; pinned Ubuntu 24.04 and reran successfully. Published Pages observed with UI 0.25.4 and design 1.1.0, canonical title, working menu and existing Day 8/30 campaign and one history record intact. No live TIPWars application console error observed. Physical iOS/Android, virtual keyboard, zoom, screen reader, exhaustive contrast, network timing, live icon cache/MIME and actual official posting remain manual follow-ups. Install architecture not added.

| Viewport (CSS px) | Home | Setup | Help | Results |
|---|---|---|---|---|
| 320×568 | PASS | PASS | PASS | PASS |
| 375×667 | PASS | PASS | PASS | PASS |
| 390×844 | PASS | PASS | PASS | PASS |
| 430×932 | PASS | PASS | PASS | PASS |
| 768×1024 | PASS | PASS | PASS | PASS |
| 1363×936 | PASS | PASS | PASS | PASS |
| 390×600 | PASS | PASS | PASS | PASS |
| 667×375 | PASS | PASS | PASS | PASS |

## Completed compliance assessment (preview scope; PASS = supported by source or completed test; NOT TESTED = outstanding scope)
| ID | Status | Evidence or exception |
|---|---|---|
| A1 | PASS | canonical TIPWars, pillar, descriptor, truthful preview metadata |
| A2 | PASS | exact outline and original raster hashes |
| A3 | PASS | Competition tokens retained |
| A4 | PASS | shared shell fonts, tabular score numerals; device readability pending B7 |
| A5 | PASS | existing component hierarchy and shared tokens retained |
| A6 | PASS | original approved crest; branded social card |
| A7 | PASS | game-specific voice and disclaimers unchanged |
| A8 | PASS | local navigation preserved, optional discovery |
| B1 | PASS | all 32 Chromium page/viewport checks completed |
| B2 | NOT TESTED | horizontal overflow passed; physical keyboard/safe area verification outstanding |
| B3 | PASS | 48px menu target measured in Chromium; physical touch outstanding |
| B4 | NOT TESTED | screen height and fixed gameplay bar require visual checks |
| B5 | NOT TESTED | theme palette retained; exhaustive component contrast not audited |
| B6 | PASS | semantic menu names, Escape and focus return verified in browser and unit test; full keyboard manual pending |
| B7 | NOT TESTED | zoom/reflow on device outstanding |
| B8 | PASS | current/disabled status, score signs and shape markers retained |
| B9 | PASS | existing offline/empty/weekly integration tests |
| B10 | NOT TESTED | full screen reader and reduced-motion device pass outstanding |
| B11 | NOT TESTED | representative device/network timing |
| B12 | PASS | draft guard tested; existing official duplicate prevention tests |
| C1 | N/A | TIPDaily outside scope |
| C2 | N/A | TIPDaily/Events outside scope |
| C3 | PASS | 1,000 matching simulation runs, weekly tests |
| C4 | N/A | TGN outside scope |
| C5 | N/A | no achievement change |
| C6 | N/A | Studio outside scope |
| C7 | N/A | TIP7 outside scope |
| C8 | N/A | TIP9 outside scope |
| C9 | N/A | TIPCoach outside scope |
| C10 | PASS | no new data collection, dependencies or misleading claims; virtual attributes disclaimer retained |
| D1 | PASS | baseline, source, reference measurements, version and scoped paths recorded |
| D2 | NOT TESTED | full physical/accessibility checks outstanding, preview only |
| D3 | PASS | explicit approval for Pages; rollback by reverting this commit, no clear-data instruction |
| D4 | PASS | successful CI deploy and live Pages UI 0.25.4 confirmation |
| E1 | PASS | source parity and identical measured live header geometry |
| E2 | PASS | shared tokens and normal spacing, device checks separate |
| E3 | PASS | exact path and name, Competition gold |
| E4 | PASS | original hashes, asset path and sizes tests; deployed icon MIME/cache not independently verified |
| E5 | PASS | canonical title/description/theme/share and absolute URL; live title verified; social unfurl not tested |
| E6 | N/A | no existing PWA architecture |
| E7 | PASS | ordered grouped destinations, visible Current and aria-current, stable same-tab links |
| E8 | PASS | toggle, Close and Escape logic/focus test |
| E9 | PASS | no menu in active campaign/reveal, save and history tests; explicit draft guard |
| E10 | PASS | Playable Preview, no production claim |
| E11 | PASS | successful deploy, live UI and menu verified; CI screenshots and app-console checks; icon MIME/cache and actual official posting pending |

## Exceptions and release gate
Active gameplay/reveal uses local compact header to avoid interrupting simulation. Results tables can be wider than normal shell; scorecard preserves dense, scrollable traditional layout. Narrow/short screens may scroll vertically to preserve readable controls. Automated responsive checks passed; physical device/AT checks are outstanding where noted; this is not production certification. User approved preview only. Review on Pages; no separate production release or other repository edits. Rollback: revert UI-only commit, do not clear browser data.
