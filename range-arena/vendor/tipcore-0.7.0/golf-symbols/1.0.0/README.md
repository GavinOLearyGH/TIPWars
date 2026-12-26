# Golf Symbol Library V1.0
**TIPCore 0.7.0 · Golf Symbol Library 1.0.0 · Design System 1.1.0**

A small, independent vocabulary of golf visuals, founded on the actual TIPDots presentation definitions. It does not define game rules, cards, scoring, bonuses, penalties, probabilities, actions, equipment, course geometry, rankings, saved data or player identities. No product is required to adopt it.

| Stable semantic ID | Display glyph | Accessible / visible label | Visual category | Reference frame |
|---|---|---|---|---|
| fairway | ≋ | Fairway | position | solid |
| green | ⚑ | Green | position | solid |
| putt | ● | One Putt | position | solid |
| short | ↗ | Short Game | skill | double |
| recovery | ↪ | Recovery | skill | double |
| rough | ≋ | Rough | trouble | dashed |
| bunker | ◒ | Bunker | trouble | dashed |
| trees | ♠ | Trees | trouble | dashed |
| water | ≈ | Water | trouble | dashed |
| tee | ⊤ | Tee | position | solid |

The nine original IDs, glyphs, labels and presentation categories are extracted from TIPDots `engine.mjs` (`TYPES`) at [2401ae319369eb890ac917bca18cd4479b752a3a](https://github.com/GavinOLearyGH/TIPDots/blob/2401ae319369eb890ac917bca18cd4479b752a3a/engine.mjs). Source fixture is a presentation-only subset; no deck counts or scoring values. Tee is the Development Lab proposal, included as a provisional visual reference with `origin: "lab-proposal"`; its use and gameplay remain product decisions. No TIPDots changes or adoption. The names `putt` and `short` retain founding semantics **One Putt** and **Short Game**, not generic aliases.

## Portable catalog and schema

`catalog.mjs` is authoritative and frozen at runtime. `npm run check` emits a language-independent `dist/golf-symbols/1.0.0/catalog.json` with the same content and matching `schemas/catalog.schema.json`. `validateGolfSymbolCatalog(input)` returns an array of errors (empty for valid input); reject unknown versions, missing/extra fields, reordered or changed definitions, duplicate semantic IDs, modified labels/glyphs/categories/tokens or gameplay values. The schema pins canonical records and order; consumers may choose any presentation order without modifying the canonical catalog. Do not identify symbols by glyph, font, index, colour, localized label or a CSS class. IDs are stable semantic keys; never repurpose an ID. A new reviewed version is required for additions or meaning/visual changes, and backward compatibility must be explicit. Store product-owned gameplay data independently; never persist rendered markup.

## Vendoring and use

Pin the immutable TIPCore 0.7.0 release commit supplied in the handoff. Vendor `golf-symbols/1.0.0/` (catalog, vectors, index, symbols.css, schema as needed), no remote CDN or dependencies. Verify manifest SHA-256 from `npm run generate`. Keep the product's existing navigation, theme, crest, focus and contract pins independently. This is not a design-system version increment.

```html
<!-- Use your already pinned Design System 1.1 theme tokens first. -->
<link rel="stylesheet" href="vendor/tipcore-0.7.0/golf-symbols/1.0.0/symbols.css">
<button type="button" id="shot-choice"></button>
```

```js
import {getGolfSymbol,renderGolfSymbol} from './vendor/tipcore-0.7.0/golf-symbols/1.0.0/index.mjs';
const symbol = getGolfSymbol('fairway'); // explicit semantics; null for unknown ID
// Only render information that the rules allow this player to see.
const button = document.querySelector('#shot-choice');
button.append(renderGolfSymbol(symbol.id)); // visible label + vector
// Attach the product-owned legal action handler; the library is not a button or an engine.
```

`renderGolfSymbol(id,{mode='vector',document})` returns an inert span. Default `vector` is a locally drawn SVG representation of the literal symbol, using currentColor and an explicit viewBox, without fonts/remote assets. `glyph` displays the exact Unicode glyph with a system-symbol font stack; verify actual iOS/Android and desktop font rendering. A font stack or emoji presentation CSS is not guaranteed to resolve missing marks. For a deterministic fallback use vector mode; `label` is the guaranteed text-only alternative, also used when SVG creation fails. No browser glyph-width guessing or remote fonts. The vector geometries are new small geometric approximations, not exact reproductions of TIPDots' existing card artwork. The original mark and text can always be used directly in a product-owned renderer.

Names remain visible in all modes; decorative marks have `aria-hidden="true"` and SVG is not focusable. A button or link wrapping the symbol gets its accessible name from the visible text. Add contextual action text or an accessible name for a product-controlled interactive surface, never announce the glyph twice. For a dense board, use visible labels or an equally clear in-view legend and non-colour distinction; do not hide the only label, use hover-only meaning or reveal hidden cards/tiles via their accessibility labels, DOM, CSS or SVG. Use a generic hidden state owned by the game until revelation is legitimate. The library is noninteractive: preserve 48px main controls, keyboard focus and responsive layout in product controls. No global selectors, global focus rules or layout override.

### Theme and distinction

CSS opts in only via `.tip-golf-symbol`. Category aliases are `--tip-golf-symbol-position-fg`, `--tip-golf-symbol-skill-fg`, `--tip-golf-symbol-trouble-fg` based on the existing theme's success/warning/error palette respectively, with `--tip-golf-symbol-surface` from surface and `--tip-golf-symbol-label-fg` from text. These are visual groupings (not success/failure, playability or score), and the shared palette and existing theme variables themselves are untouched. Local product presentation can supply scoped overrides, after checking applicable text contrast ≥4.5:1 and graphical/border contrast ≥3:1; no colour-only meanings. Keep visible names plus solid, double and dashed category frames. Fairway and Rough intentionally share ≋ and equal vector wave geometry: **Fairway** + solid frame vs **Rough** + dashed frame, works in monochrome/forced colours. TIPDots uses the same glyph with its existing card label/category/penalty UI; leave it unchanged. A trouble symbol does not imply a scoring penalty in other games. A Tee symbol does not imply a playable location, turn or completion.

### Reference and validation

Serve the local checkout or generated `dist/` after `npm run check`; open [demo/golf-symbols.html](../../demo/golf-symbols.html) for all 10 symbols, three existing themes, glyph/vector/label comparison. This reference is not a public page/launcher. Node tests verify source parity, schema, unknown-ID rejection, exact immutable catalog, protected runtime hashes and no registry or contract change. Chromium/WebKit CI exercises themes, all modes, accessible labels, fallback, reflow and computed contrast. Physical devices, screen readers and product-specific board/control/privacy tests are required at adoption; no cross-platform guarantee beyond tested reference behavior. No deployment or new launcher authorized.

See [portfolio transition proposal](../../docs/architecture/golf-symbols/TIPGames-product-transition.md), [TIPTour handoff](../../docs/architecture/golf-symbols/TIPTour-handoff.md), [TIPWars Range Arena handoff](../../docs/architecture/golf-symbols/TIPWars-Range-Arena-handoff.md).
