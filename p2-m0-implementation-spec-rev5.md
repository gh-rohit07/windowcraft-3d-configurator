# WindowCraft P2 M0 — Implementation Specification, Revision 5

**Status:** Complete standalone specification for approval. Not approved. No M0 code has been written.
**Baseline:** commit `475951beb55ea1842b17a15744cc69577d7bbc7d`, *Complete P1.7.1 sash interaction and accessibility fixes*, branch `feature/p17-code-review` (implementation worktree `C:\Users\sovan\Downloads\Code\windowcraft-ai1`).
**Supersedes:** Revision 4 (`p2-m0-implementation-spec.md`), which received a NOT READY verdict in the independent specification review.
**Primary correction register:** `p2-m0-specification-independent-review.md` (24 findings, §8.1 and §8.2 corrections).

---

## 1. Executive summary

M0 characterises the P1.7.1 baseline before any P2 domain work. It adds tests and one baseline record. It changes no production code, no existing test, no configuration and no dependency.

Revision 5 closes the review's verdict as follows:

- **Test matrix.** 30 proposed test IDs, 31 test declarations, 76 new executed cases. After M0, the suite should hold 73 declarations and 151 executed cases (75 existing plus 76 new). These are static expectations. None has been executed.
- **Accessibility.** U-05.10 now asserts the actual `aria-valuetext` strings. Revision 4 claimed the attribute was absent; the template binds it on both sliders (`app.html` lines 126 and 148). KD-5 is corrected to describe a test gap, not a source gap.
- **Configuration surface.** The `<select>` option lists, labels, order, defaults and label associations are now characterised (OPT-01). Revision 4 had no coverage for them.
- **Pricing.** Production pricing is tested through the real App with rendered text. The exhaustive reference grid is a separate arithmetic check. It is not an execution of the production App.
- **Fingerprint.** The grid runs in the default suite (FP-01, FP-02) with a fully specified algorithm: iteration order, serialization, FNV-1a initialisation and update, expected fingerprint `c257d4f8`, expected mismatch count 1,690,798, and a pass criterion. The fingerprint still needs independent reproduction (see §6.6).
- **Helper placement.** Helpers move to root-level `testing/`, outside `src/`, so they are not type-checked by `tsconfig.app.json`. This is an implementation-time gate, not a verified fact (see §7.3).
- **Duplicates.** Seven proposed tests are removed, each mapped to the existing assertion that already covers it (§5.4).
- **Open items.** Freebuff's fingerprint reproduction, user approval of decisions Q1–Q6, and the verification gates in §8 and §9.

---

## 2. Verified baseline and evidence provenance

### 2.1 Evidence classes

Every factual statement in this specification is tagged with one of these classes:

| Class | Meaning | Who produced it |
|---|---|---|
| **EXT-EXEC** | Command execution reported by an external agent (Freebuff or Antigravity). Logs cited where they exist. | The external agent. Not reproduced by the author. |
| **EXT-STATIC** | Static source reading reported by an external reviewer. | The external reviewer. The author re-checked the items marked in §2.3. |
| **AUTH-STATIC** | Static source inspection by the author on the extraction at `scratchpad/base475/` (no `.git`, no `node_modules`). | The author. Read-only. |
| **AUTH-SANDBOX** | A computation run by the author in an isolated sandbox, outside the worktree (Linux, Node v22.23.5). Not a worktree execution. | The author. Not an M0 result. |
| **TBR** | To be recorded from an actual run in the verified environment. | Nobody yet. |

The author has **not** executed any command in the implementation worktree. The author has **not** run the test suite or the production build. Statements such as "75/75 passes" are EXT-EXEC claims.

### 2.2 Baseline facts

| Fact | Class | Source |
|---|---|---|
| HEAD is `475951beb55ea1842b17a15744cc69577d7bbc7d` on `feature/p17-code-review` | EXT-EXEC | Readiness audit §2; Freebuff audit §1 (`git rev-parse`, `git log -1`) |
| Commit date 2026-12-06 18:22:25 +0530 | EXT-EXEC | Freebuff audit §1 |
| Working tree: only `?? docs/` | EXT-EXEC | `git status --short` in both reviews |
| Stash `stash@{0}` present, not to be touched | EXT-EXEC | Freebuff audit §1; review §1 |
| Node v22.23.5, npm 10.9.9 | EXT-EXEC | Readiness §10.2; review §1 |
| `npm ci`: 301 packages, 0 vulnerabilities, no manifest or lockfile change | EXT-EXEC | Readiness §10.2 |
| `npm test -- --watch=false`: 75/75 (11 App, 64 component), three consecutive runs | EXT-EXEC | Readiness §10.2; review §1 |
| `ng build` exit 0; `main` 875.72 kB (196.56 kB transfer); `app.css` 7.05 kB; two budget warnings | EXT-EXEC | Readiness §10.2; review ME-7 |
| The 78/78 figure is 75 committed tests plus 3 temporary probes, since deleted | EXT-EXEC | Review §1.2 (`docs/evidence/p171-final-qa-spec.log`) |
| Package versions: Angular 22.3.0, TypeScript 6.0.3, Three.js 0.187.0, Vitest 5.1.2, jsdom 31.0.1; no `@types/node` | AUTH-STATIC | `scratchpad/base475/package-lock.json`, `package.json` |
| `packageManager` `npm@10.9.9`; no `engines` field | AUTH-STATIC | `package.json` |
| Static test counts: `app.spec.ts` 355 lines, 11 cases; component spec 2,563 lines, 64 cases | AUTH-STATIC, consistent with EXT-EXEC | Freebuff audit §2 |

### 2.3 Source anchors re-checked by the author (AUTH-STATIC on `scratchpad/base475/`)

| Anchor | Re-checked content |
|---|---|
| `app.html` 81–91 | `#frameColor` `<select>` with `(change)` at line 85; five `<option>` values |
| `app.html` 97–106 | `#glassType` `<select>` with `(change)` at line 101; four `<option>` values |
| `app.html` 47, 67 | `inputmode="numeric"` on `#width` and `#height` |
| `app.html` 40–76 | `label[for]` for width and height; `aria-describedby="width-hint"` / `"height-hint"` |
| `app.html` 80, 96, 112, 134 | `label[for]` for `frameColor`, `glassType`, `frontSashOpen`, `backSashOpen` |
| `app.html` 113, 135 | `.field__value` containing `{{ frontSashPercent }}%` and `{{ backSashPercent }}%` |
| `app.html` 126, 148 | `[attr.aria-valuetext]` on both sliders |
| `app.html` 128, 150 | `aria-describedby="sashes-hint"` on both sliders |
| `app.html` 152–155 | `#sashes-hint` text: "Drag sashes in 3D or use sliders (max: front {{maxFrontSashPercent}}%, rear {{maxBackSashPercent}}%; combined up to 100%)." |
| `app.html` 180–190 | 2D preview `role="img"`; composed `aria-label`: "Preview of a two-panel sliding window, {width} by {height} millimetres, {frameColor} frame, {glassType}." |
| `app.html` 203–205 | `<figcaption>`: "Two-panel slider · {width} × {height} mm · {frameColor} · {glassType}" |
| `app.html` 225 | `<p class="quote__amount" aria-live="polite" aria-atomic="true">` |
| `app.html` 226 | `{{ estimatedPrice.toFixed(2) }}` in `.quote__number` |
| Component template line 6–7 | canvas `role="img"`, `aria-label="3D preview of the window frame"` |
| Component template line 11 | `<p class="preview-fallback" role="status">` |
| Component `clampMm` ~1898–1903 | non-finite input returns `fallback` |
| Component `clampUnit` ~1966–1972 | non-finite input returns **0**; otherwise clamps to [0, 1] |
| Component spec 2005–2019 | `it.each` of 3 rows: `{300, 0.049}`, `{1200, 0.499}`, `{4000, 1.899}`; asserts `state.maxSashTravelM` `toBeCloseTo(expectedLmaxM, 5)` at line 2019 |
| Component spec 2270 | `pointercancel` dispatched inside C33's range (2166–2273) |
| Component spec 2175 | `releasePointerCapture` stub defined; no call-count assertion found in 2166–2273 |

### 2.4 Disagreements with the external reports

| # | Report claim | Author finding | Resolution |
|---|---|---|---|
| D-1 | Review HI-4: line 2007 "does not contain a travel table"; S-02 must be NEW. | The 2007 table rows carry `expectedLmaxM` and assert `maxSashTravelM` at line 2019. | **S-02 is EXISTING** (2007–2019). The table's title is about clearance, but the travel values are asserted in the same test. |
| D-2 | Review CR-2 and ME-7 treat the grid's arithmetic as too slow or unsuitable for the default suite. | The grid ran in 2.74 s wall-clock in the author's sandbox, consistent with Freebuff's 1.63 s. | Accepted. The grid stays in the default suite subject to the runtime gate (§6.7). |
| D-3 | Review HI-2 and Freebuff's P-03 text: "the same tie is resolved in opposite directions." | Across the whole grid, every mismatch rounds **down**. Exact ties are sometimes correct (333×333 gives 1663.34, matching half-up) and sometimes low (301×301 gives 1359.01 against 1359.02). | Adopted with the refined wording: production never rounds a tie up incorrectly, and some ties round down. |
| D-4 | Freebuff audit: "`pointercancel` release is covered by the C33 spy." | The release spy at 2175 is defined but no call-count assertion appears in 2166–2273. | PTR-12 is **retained as NEW** (§4.3). |
| D-5 | Review (fingerprint section): the candidate `606b9839` was not stated with an algorithm. | The only occurrence in the materials available to the author has no serialization. | `606b9839` is **retired**. The author's defined serialization gives `c257d4f8` (§6.4). |

---

## 3. Approved-scope proposal and decision register

### 3.1 Scope

**In scope:** characterisation tests that pass against unchanged baseline behaviour. Each known issue is documented, and where useful characterised, without a fix (Q1).

**Out of scope (prohibited in M0):** production source changes; existing test changes (including splitting or reorganising C34); configuration or dependency changes; pricing or validation refactoring; new product features; geometry changes; M1 or later work; changes to previous QA evidence; stash modification; unauthorised commit or push.

### 3.2 Decision register

| ID | Decision (from the attachment) | Effect in Revision 5 | Status |
|---|---|---|---|
| Q1 | Characterisation tests must pass against unchanged baseline behaviour. Known issues may be documented and characterised without fixing. | All NEW tests are written to pass on `475951b`. KD-2 and KD-4 are characterised with explicit labels. | Proposed, awaiting approval |
| Q2 | The 0.015 coefficient remains an unvalidated placeholder; commercial pricing and rounding policy are deferred to M3. | P-03 labels its rows as placeholder-price behaviour. No test asserts a commercial value. | Proposed, awaiting approval |
| Q3 | Include the exhaustive fingerprint in the default Vitest suite, provided the runtime is acceptable. Target below 10 s. Otherwise define a mandatory alternative command. | FP-01 and FP-02 run in the default suite. §6.7 defines the gate and the fallback. | Proposed, awaiting approval |
| Q4 | Freebuff is the independent QA reviewer; Antigravity is the implementation agent. | §9 gives Freebuff the verification handoff. | Proposed, awaiting approval |
| Q5 | Commit the baseline record and approved tests only after successful verification and explicit user authorisation. | §8 step 10; §9 gate 19. | Proposed, awaiting approval |
| Q6 | Preserve existing unwired reset methods and compatibility surfaces; defer architectural change. | SASH-02 calls `resetSashPositions` directly. Nothing is wired. KD-3. | Proposed, awaiting approval |

### 3.3 Count policy

The attachment asks for a justified count, not a fixed one. Revision 5 uses the review's 31-test starting point and reconciles it in §4.5. Declarations and executed cases are counted separately throughout.

---

## 4. Complete characterisation matrix

### 4.1 Conventions

- **Status** is one of EXISTING (already covered, cited, not re-tested), NEW (added in M0), NEW-COND (added only if its gate passes), or DEVICE (outside jsdom scope).
- **Declarations** count `it(...)` and `it.each(...)` blocks. **Cases** count the executed rows of each `it.each`.
- **Anchors** are `475951b` line numbers, re-checked where marked in §2.3 and otherwise taken from the external review (EXT-STATIC).
- **Labels:** DEFECT-LABELLED means the test asserts current behaviour that is a known defect, with the label in its name and in a comment. A divergence that is not a defect carries no label.

### 4.2 Existing coverage cited, not re-tested

| Requirement | Existing coverage | Status |
|---|---|---|
| Default App render and price text | App spec 85 (`18000.00`) | EXISTING |
| Input forwarding to 3D component | App spec 93 | EXISTING |
| Width/height/colour/glass sync across 2D, 3D, quote | App spec 104 | EXISTING |
| Dimension validation rows (empty, non-numeric, zero, negative, below/above bounds) | App spec 153 (`it.each`, 6 rows, EXT-STATIC) | EXISTING |
| Sash sync, dynamic maxima, half-percent rounding, clamp at over-max, reset, price invariance | App spec 249 (sub-blocks around 266–352) | EXISTING |
| Component dimension clamping | Component spec 641 (table, title 648) | EXISTING |
| Frame preset table | Component spec 1680 (5 rows), title 1757 | EXISTING |
| Glass preset table | Component spec 1820 (4 rows), title 1862 | EXISTING |
| Preset in-place update, no rebuild | Component spec 1680→1757, 1820→1862 | EXISTING |
| Bounded geometry across dimension toggles (not a preset test) | Component spec 1590 | EXISTING (GEO-01) |
| Hardware clamp boundaries (6 rows) | Component spec 1516 (title 1560) | EXISTING |
| Coalescing, preset colours, unknown-preset no-render | Component spec 1197, 1253 | EXISTING |
| Transform-only sash movement | Component spec 1915 (calls `resetSashPositions` at 1989) | EXISTING |
| Coupled sash travel values (3 rows, `maxSashTravelM` for 300/1200/4000 mm) | Component spec 2007–2019 (asserted at 2019) | EXISTING (S-02) |
| Openings preserved across width resize | Component spec 2113 | EXISTING |
| Drag and cancel, controls restored on `pointercancel` | Component spec 2166–2273 (`pointercancel` at 2270) | EXISTING, except release count (PTR-12) |
| Right-click rejected, multi-pointer owner 11 vs 12, `setPointerCapture` once, `lostpointercapture` releases owner, edge-on near 88.5° | Component spec 2274 and 2415–2455 | EXISTING |
| WebGL fallback, partial-init cleanup | Component spec 333, 355 | EXISTING |
| Environment and tone mapping | Component spec 383, 405, 435 | EXISTING |
| Structure counts (49 meshes, 34 instanced, 119 instances, 6,424 triangles, 32 geometries, 6 materials) | Component spec 450, 1398 | EXISTING |
| Camera framing, damping | Component spec 827, 875 | EXISTING |
| Resize and zoom preservation on ordinary resize | Component spec 912, 954, 991 | EXISTING |
| Visibility pause | Component spec 1055, 1107 | EXISTING |
| Zero-size framing | Component spec 1138, 1159 | EXISTING |
| Context loss | Component spec 2461 | EXISTING |
| Dispose | Component spec 2513 | EXISTING |

### 4.3 NEW characterisation tests

Each entry gives the ID, requirement, file, the setup, action and expectations, the existing coverage comparison, mocks and cleanup. Full assertion-level detail for the DOM and mock-heavy tests is in §4.4.

#### 4.3.1 Slider and accessibility (`app.slider-characterisation.spec.ts`, `app.dom-strings.spec.ts`)

**U-05.10: `aria-valuetext` content.** Requirement: the readout string is part of the accessible contract (R2, CR-1). File: `app.slider-characterisation.spec.ts`. Setup: `createAppFixture()`, default inputs. Action: read the two sliders at 0/0, then set front to 65 through the DOM and dispatch `input`. Expectations: at 0/0, `#frontSashOpen` `aria-valuetext` is `"0% of track (max 100%)"` and `#backSashOpen` is `"0% of track (max 100%)"`. At 65/0, front is `"65% of track (max 100%)"` and rear is `"0% of track (max 35%)"`. Existing comparison: none; App spec 249 does not read `aria-valuetext`. Mocks: as App spec 249 (`ResizeObserver`, `requestAnimationFrame`, `IntersectionObserver`, WebGL and environment factories). Cleanup: `fixture.destroy()`; restore spies. Limitation: jsdom evaluates the Angular binding; live screen-reader announcement is DEVICE. Labelled: no (asserts correct behaviour).

**U-05.11: `aria-valuemin` and `inputmode` scope.** Requirement: attribute scope, ME-1. File: `app.slider-characterisation.spec.ts`. Action: read attributes after `fixture.detectChanges()`. Expectations: both sliders have `aria-valuemin === "0"`; `#frontSashOpen` and `#backSashOpen` have **no** `inputmode` attribute; `#width` and `#height` have `inputmode === "numeric"`. The width and height assertions are scoped to those elements. Existing comparison: none. Labelled: no. Note: `aria-valuemin="0"` is correct behaviour, not a defect.

**U-11: visible strings and wiring (`app.dom-strings.spec.ts`).** Requirement: caption, accessible labels, hint and readout text (R3, ME-3). Expectations, all read from the DOM with whitespace normalised to single spaces:
- `figcaption.preview__caption` text at 1200×1000, Anthracite, Double Glazing: `"Two-panel slider · 1200 × 1000 mm · Anthracite · Double Glazing"`.
- 2D preview `role="img"` `aria-label` at the same state: `"Preview of a two-panel sliding window, 1200 by 1000 millimetres, Anthracite frame, Double Glazing."`
- `#width-hint` text `"Typical range: 300–4000 mm."`; `#height-hint` text `"Typical range: 300–3000 mm."`.
- `#sashes-hint` text after front 65 / rear 0: `"Drag sashes in 3D or use sliders (max: front 100%, rear 35%; combined up to 100%)."`. The text is taken from `app.html` lines 152–155 and includes the template's maxima.
- `.field__value` texts after front 65: front `"65%"`, rear `"0%"`.
- `aria-describedby`: `#width` → `width-hint`; `#height` → `height-hint`; `#frontSashOpen` and `#backSashOpen` → `sashes-hint`. Each referenced id must exist in the DOM.
- Existing comparison: none for these strings. Labelled: no.

**U-12: labels, roles and live regions (`app.dom-strings.spec.ts`).** Requirement: role, label and live-region contract (R3, CR-1 scope).
- 3D canvas: `role="img"` and `aria-label="3D preview of the window frame"`. Read from the App fixture's canvas.
- Fallback: force the renderer factory to throw, then assert `.preview-fallback` has `role="status"` and non-empty text content. The status assertion is on the failure path; the happy path has no fallback element.
- `.quote__amount`: `aria-live="polite"` and `aria-atomic="true"`.
- Label association: every `input` and `select` in the form (six controls: `#width`, `#height`, `#frameColor`, `#glassType`, `#frontSashOpen`, `#backSashOpen`) has a `<label for=…>` whose `for` matches its `id`. Assert by counting matches: six of six.
- Existing comparison: App spec 249 reads `aria-valuemax`, not `role`, `aria-live` or labels. Labelled: no.
- Mocks: the renderer factory is overridden to throw in one case only; the rest use the fake renderer.

#### 4.3.2 Configuration surface (`app.dom-strings.spec.ts`)

**OPT-01: dropdown configuration surface.** Requirement: HI-5, R1, and the review's explicit request to distinguish DOM configuration from preset-map coverage. Setup: `createAppFixture()` at default inputs. Expectations:
- `#frameColor` option values, in order: `Anthracite`, `White`, `Jet Black`, `Aluminium Grey`, `Golden Oak`. Visible labels match the values. `selectedIndex === 0`; `select.value === "Anthracite"`.
- `#glassType` option values, in order: `Double Glazing`, `Triple Glazing`, `Laminated Safety Glass`, `Tinted Solar Glass`. `selectedIndex === 0`; `select.value === "Double Glazing"`.
- The `<label for>` association is covered by U-12, not repeated here.
- Change path: set `frameColor` select to `White` and dispatch `change`; assert `.window[data-frame]` equals `White` and the figcaption contains `White`. Repeat for `glassType` with `Triple Glazing`.
- Existing comparison: App spec 104 changes colour and glass through the model, not through the `<select>` DOM event. The `change` path (`app.html` 85, 101) is not covered elsewhere. Labelled: no.

#### 4.3.3 Dimension entry (`app.dom-strings.spec.ts` for DOM rows, `app.pricing.spec.ts` for price rows)

**DIM-01: dimension entry and commit contract.** Requirement: whitespace, non-finite values, fractional values and the raw-versus-validated distinction (R5, G13). Five `it.each` rows, each driven through `App` (domain) and checked in the DOM where noted:
1. `" 1200 "` committed on blur: `width === 1200`; `widthInput === "1200"`.
2. `"Infinity"` committed: `width === 1200` (fallback).
3. `"-Infinity"` committed: `width === 1200` (fallback).
4. `"1200.5"` committed: `width === 1200.5` (not rounded); price text `"18007.50"`, from `1200.5 × 1000 × 0.015` (AUTH-SANDBOX evaluation of the production expression: 18007.50).
5. In-progress `"150"` typed with `input` (no blur): `width === 300` immediately and the preview clamps; `widthInput === "150"` (raw text kept); after blur, `widthInput === "300"`.
- Existing comparison: App spec 153 covers empty, non-numeric, zero, negative, below-minimum and above-maximum rows. `NaN` falls under the non-numeric row there and is not repeated. Rows 1–5 are not in that table.
- Source: `app.ts` `validateDimension` and the commit path (EXT-STATIC, re-check at implementation).
- Labelled: no. Known limitation: `<input step="10">` is a browser hint only; no test asserts browser step behaviour (J2).

#### 4.3.4 Price (`app.pricing.spec.ts`)

**PRC-01: price independence across all configuration options.** Requirement: option independence (ME-5, R4, PRC-01). 20 `it.each` rows: five frame colours × four glass types. Setup: width 1200, height 1000. Action: select the frame and glass through the DOM `change` path. Expectation: `.quote__number` text is `"18000.00"` in every row. Existing comparison: App spec 104 and 249 check price after dimension or sash changes only; no option is varied. Labelled: no. Note: the test asserts the placeholder price as a fact of the baseline (Q2); it does not endorse it.

**P-03: fractional and rounding characterisation.** Requirement: fractional rows with source-supported values, the tie behaviour (ME-5, ME-6, CR-2 Q2). Five `it.each` rows, rendered through the App (`.quote__number` text):

| Row | Width × height | Rendered text | Exact value (cents) | Half-up value | Label |
|---|---|---|---|---|---|
| a | 1201 × 999 | `17996.99` | 1799698.5 | 1799699 (`17996.99`) | none (matches half-up) |
| b | 301 × 301 | `1359.01` | 135901.5 | 135902 (`1359.02`) | **DEFECT-LABELLED** (rounds down) |
| c | 333 × 333 | `1663.34` | 166333.5 | 166334 (`1663.34`) | none (matches half-up) |
| d | 999 × 1001 | `14999.98` | 1499998.5 | 1499999 (`14999.99`) | **DEFECT-LABELLED** (rounds down) |
| e | 4000 × 1000 | `60000.00` | 6000000 | 6000000 (`60000.00`) | none (new pair, exact) |

- Exact cents are `1.5 × w × h`, from `w × h × 0.015` dollars (AUTH-STATIC derivation; AUTH-SANDBOX evaluation of `toFixed(2)`).
- Rows b and d are labelled per Q1. Their comments state the half-up value and point to FP-01.
- Existing comparison: 1200×1000 (`18000.00`) is covered by App spec 85; 300×300 (`1350.00`) and 4000×3000 (`180000.00`) are covered by App spec 153 (EXT-STATIC; re-check). They are not repeated here. The 6-digit total is covered by the same row.
- Labelled: rows b and d only.

#### 4.3.5 Sash behaviour (`app.slider-characterisation.spec.ts`, `window-preview-3d.sash-sync.spec.ts`, `window-preview-3d.drag.spec.ts`, `window-preview-3d.clearance.spec.ts`)

**S-06: simultaneous component input (A-08).** Requirement: KD-4, HI-2. File: `window-preview-3d.sash-sync.spec.ts`. Setup: component fixture, no drag. Action: in one change detection cycle, set both `frontSashOpen` and `backSashOpen` to `1`, then `detectChanges()`. Expectation: applied front position corresponds to `1.0`; `backSashOpen()` is `0` after the write-back (per `syncSashOpenState` front-priority branch: `nextBack = min(candidateBack, max(0, 1 − nextFront))`). Existing comparison: no existing test sets both models in one cycle. Labelled: **no DEFECT label** (HI-2). Reachability (§5.2): the App UI cannot produce this input. Mocks: as the component spec harness.

**S-07: sequential App input, rear-first ordering (A-09).** Requirement: sequential App input, rear-first direction (U-05.9 folded in). File: `app.slider-characterisation.spec.ts`. Setup: `createAppFixture()`. Action: set the rear slider to `35` through the DOM and dispatch `input`; then read the front slider. Expectation: front `max` attribute and `aria-valuemax` are `65`; rear `aria-valuenow` is `35`; front `aria-valuenow` is `0`. The rear-first order is not asserted elsewhere (App spec 249 sets front first). **Gate:** before implementation, confirm App spec 249 does not already read front maxima after a rear-only write. If it does, S-07 is removed and the mapping recorded in §5.4. Labelled: no.

**S-03: opening-combination clearance sweep.** Requirement: ME-8, the distinct opening axis. File: `window-preview-3d.clearance.spec.ts`. 8 rows: widths {300, 4000} × sash states {(0,0), (1,0), (0,1), (0.6, 0.4)}. Action: set width, front, rear through component inputs; `detectChanges()`. Expectations (relations, not numbers): the sash groups' Box3 bounds stay inside the track bounds; handle and lock boxes do not intersect the meeting stile or the opposite sash; the front and rear positions equal `closedSashOffsetX ∓ fraction × maxSashTravelM`. Existing comparison: component spec 2007–2019 covers the closed state at 300/1200/4000 mm; the opening axis is not covered. Labelled: no. Limitation: uses the existing hardware geometry as built; no geometry change.

**PTR-10: plane versus screen projection mode.** Requirement: projection thresholds (`planeDot ≥ 0.25`). File: `window-preview-3d.drag.spec.ts`. 2 rows: front-facing camera (plane mode) and near-edge-on (screen mode). Action: start a drag through the real raycaster. Expectation: the active session's `mode` matches the row. Necessity: the public observable (finite, opening result) is already covered by C34; the mode itself requires a narrow read of the session object, justified here and nowhere else. Existing comparison: C34 edge-on case asserts finite opening only. Labelled: no.

**PTR-11: plane intersection null below threshold.** File: `window-preview-3d.drag.spec.ts`. Action: call `intersectDragPlane` (narrow cast) with a ray whose direction satisfies `|ray·normal| < 0.1`. Expectation: returns `null`. Existing comparison: none. Labelled: no.

**SASH-01: pointer-path boundary clamp.** Requirement: R10, G10. File: `window-preview-3d.drag.spec.ts`. Setup: rear at 1.0 through the model, controls enabled. Action: real-raycaster drag of the front sash by 80 px. Expectation: front stays `0`; rear stays `1`; `controls.enabled === true` after pointer up. Existing comparison: C31 covers the model path only. Labelled: no.

**PTR-04, PTR-05, PTR-08, PTR-12 (`window-preview-3d.pointer.spec.ts`).**
- PTR-04: middle button (`button: 1`) rejected before hit testing: no session starts; `setPointerCapture` not called. Existing comparison: C34 covers `button: 2` only.
- PTR-05: right-click (`button: 2`) with no active drag: `defaultPrevented === false`; `stopPropagation` not called. The guard returns before `preventDefault`. Existing comparison: C34 asserts rejection, not pass-through.
- PTR-08: `lostpointercapture` for a foreign pointer id while a drag is active: session remains active; controls remain disabled. Existing comparison: C34 covers owner release only.
- PTR-12: `pointercancel` for the owner releases capture exactly once and re-enables controls. Existing comparison: C33 dispatches `pointercancel` at 2270 and asserts control restoration; no release-count assertion appears in 2166–2273 (D-4).

#### 4.3.6 Lifecycle and session (`window-preview-3d.lifecycle.spec.ts`, `window-preview-3d.option-sash.spec.ts`)

**U-13: console-clean interactions.** Requirement: P1.7.1 rendering and interaction hygiene. Scope, precise: spies on `console.error` and `console.warn` are installed before the test body and asserted empty at its end. The body runs, in order: mount; width and height change; frame and glass change; front and rear sash input; a drag start, move and up through the real raycaster; a resize; destroy. The fallback path (C01) and any test that intentionally throws are excluded. Existing comparison: none. Labelled: no. Note: console silence is a jsdom observation; it is not proof of GPU or browser console silence.

**L-10: camera after background orbit.** Requirement: P1.7 OrbitControls recovery (protected item 6). Action: apply a rotate through `OrbitControls` (controls API, not a pointer drag), then `update()`. Expectation: camera position changes; `frontSashOpen` and `backSashOpen` unchanged. Existing comparison: C09 and C11 cover damping and loop, not an orbit change with openings present. Labelled: no.

**SES-01: dimension change while custom-zoomed.** Requirement: R8, G5. Action: zoom in (`dollyIn` through the controls API); change width; `detectChanges()`. Expectation: distance divided by fit distance is unchanged (zoom ratio preserved); azimuth and elevation unchanged; exactly one rebuild. Existing comparison: C13 and C14 cover custom zoom on resize, not on a geometry rebuild. Labelled: no.

**SES-02: dimension change during an active drag.** Requirement: R9, G6. Action: start a real-raycaster drag; change width while the pointer is held. Expectation: `activeSashDrag === null`; `releasePointerCapture` called for that pointer id; `controls.enabled === true`; no sash position jump on the next move. Existing comparison: none. Labelled: no.

**SES-03: device pixel ratio.** Requirement: R12, G7, `Math.min(devicePixelRatio, 2)` at `window-preview-3d.component.ts` 1915–1930. Three `it.each` rows: DPR 3 on init gives `setPixelRatio(2)`; changing only DPR and resizing re-applies `setPixelRatio(2)`; unchanged DPR and size calls nothing. Mock: `Object.defineProperty(window, 'devicePixelRatio', …)` with restore in cleanup. Existing comparison: the fake renderer records `setPixelRatio` but no test varies DPR (grep of the spec finds only the mock at line 80). Labelled: no.

**SES-04: context restore failure.** Requirement: R13, G8. Action: dispatch `webglcontextlost`, then make the environment factory throw on restore and dispatch `webglcontextrestored`. Expectations: `unavailable()` is `true`; `.preview-fallback` is visible; no second set of listeners; the renderer is disposed once. Existing comparison: C35 covers the successful restore only. Labelled: no. Limitation: synthetic events on a canvas without a real context (J8).

**SES-05: teardown during drag and idempotent dispose.** Requirement: R14, G9. Action: start a drag; call `destroy()`. Expectations: pointer capture released; controls re-enabled before teardown; a second `dispose()` does not throw and does not double-dispose geometries; after destroy the private `scene` is `null` (narrow read). Existing comparison: C36 covers ordinary destroy. Labelled: no.

**OPT-02: material changes while a sash is open.** Requirement: R7, G4, P1.7 regression plan R09 step 3. File: `window-preview-3d.option-sash.spec.ts`. Two declarations: frame (`it.each` 5 presets) and glass (`it.each` 4 presets). Setup: front at 0.6 through the model. Action: change the preset. Expectations: zero geometry disposals; zero rebuilds; `sashFrontGroup.position.x` unchanged; exactly one render per change. Existing comparison: C28 and C29 run closed (0/0) only. Labelled: no.

**SASH-02: non-finite sash inputs and no-op reset.** Requirement: R11, G11. Action: set `frontSashOpen = NaN` and `backSashOpen = Infinity` through the model; `detectChanges()`. Expectations: both applied values `0` (per `clampUnit`, non-finite maps to 0); `front + back ≤ 1`; sash positions finite. Then call `resetSashPositions()` (narrow cast, protected method) at 0/0; expect no render scheduled. Existing comparison: none for non-finite; `resetSashPositions` appears only at 986, 1049 and 1989 in the existing spec, none at 0/0 with a render check. Labelled: no. Note: the `Infinity → 0` policy is a deliberate reading of `clampUnit`, to be re-checked by the implementer.

**DIM-02: sash state survives dimension edits (App level).** Requirement: R6. File: `app.slider-characterisation.spec.ts`. Setup: front 45 and rear 25 through the DOM. Action: change width 1200 → 2400 through the DOM and blur. Expectations: `aria-valuenow` values remain 45 and 25; both slider maxima unchanged (front `max` 75 = 100 − rear 25; rear `max` 55 = 100 − front 45, consistent with the complementary rule) — **re-derive at implementation from the App getters**; `.field__value` texts unchanged; the price text is the new value `"36000.00"` (2400 × 1000 × 0.015); reset still returns both to 0. Existing comparison: C32 covers openings at the component level only; App spec 249 does not change width. Labelled: no.

**INT-01 (conditional): App-to-3D pointer round trip.** Requirement: the integration gap (G12, K7). File: `app.slider-characterisation.spec.ts`. Action (if the gate passes): drive a real-raycaster drag on the App's 3D canvas; assert the App's slider `value` and `aria-valuenow` change. **Gate:** implement only if the App fixture can reproduce the component's raycaster stub using the helpers in §7.2 without duplicating more than the component harness pattern and without new private-state reads beyond those already in §4.3. If the gate fails, record the deferral in §10 and do not count INT-01.

#### 4.3.7 Pricing reference (`pricing-fingerprint.spec.ts`, §6)

**FP-01: exhaustive reference grid.** Asserts the grid totals, mismatch counts, direction and fingerprint (§6). One declaration, one case.

**FP-02: reference oracle self-check.** Asserts the reference formula on two rows, so the oracle itself is checked: `(1200, 1000)` → `1800000` cents; `(301, 301)` → `135902` cents (half-up). Two `it.each` rows. The rows use only the reference function, not the App.

#### 4.3.8 Summary of NEW declarations and cases

| ID | Declarations | Cases | File |
|---|---|---|---|
| U-05.10 | 1 | 1 | app.slider-characterisation |
| U-05.11 | 1 | 1 | app.slider-characterisation |
| S-07 | 1 | 1 | app.slider-characterisation |
| DIM-02 | 1 | 1 | app.slider-characterisation |
| U-11 | 1 | 1 | app.dom-strings |
| U-12 | 1 | 1 | app.dom-strings |
| OPT-01 | 1 | 1 | app.dom-strings |
| DIM-01 | 1 | 5 | app.dom-strings |
| PRC-01 | 1 | 20 | app.pricing |
| P-03 | 1 | 5 | app.pricing |
| S-06 | 1 | 1 | window-preview-3d.sash-sync |
| SASH-02 | 1 | 1 | window-preview-3d.sash-sync |
| S-03 | 1 | 8 | window-preview-3d.clearance |
| PTR-10 | 1 | 2 | window-preview-3d.drag |
| PTR-11 | 1 | 1 | window-preview-3d.drag |
| SASH-01 | 1 | 1 | window-preview-3d.drag |
| PTR-04 | 1 | 1 | window-preview-3d.pointer |
| PTR-05 | 1 | 1 | window-preview-3d.pointer |
| PTR-08 | 1 | 1 | window-preview-3d.pointer |
| PTR-12 | 1 | 1 | window-preview-3d.pointer |
| OPT-02 | 2 | 9 | window-preview-3d.option-sash |
| U-13 | 1 | 1 | window-preview-3d.lifecycle |
| L-10 | 1 | 1 | window-preview-3d.lifecycle |
| SES-01 | 1 | 1 | window-preview-3d.lifecycle |
| SES-02 | 1 | 1 | window-preview-3d.lifecycle |
| SES-03 | 1 | 3 | window-preview-3d.lifecycle |
| SES-04 | 1 | 1 | window-preview-3d.lifecycle |
| SES-05 | 1 | 1 | window-preview-3d.lifecycle |
| FP-01 | 1 | 1 | pricing-fingerprint |
| FP-02 | 1 | 2 | pricing-fingerprint |
| **Total** | **31** | **76** | |

Declarations: 31 across 30 IDs (OPT-02 is two declarations). Cases: 76.

INT-01, if the gate passes, adds 1 declaration and 1 case, and is not included in the totals above.

### 4.4 Assertion-level detail for DOM-string tests

The values below are exact. Each is read from the DOM after `fixture.detectChanges()` and `await fixture.whenStable()`, with whitespace normalised.

| Element | Selector | Expected text or attribute at 1200 × 1000, Anthracite, Double Glazing, sashes 0/0 |
|---|---|---|
| Caption | `figcaption.preview__caption` | `Two-panel slider · 1200 × 1000 mm · Anthracite · Double Glazing` |
| 2D preview | `[role="img"]` inside the preview | `aria-label` = `Preview of a two-panel sliding window, 1200 by 1000 millimetres, Anthracite frame, Double Glazing.` |
| Width hint | `#width-hint` | `Typical range: 300–4000 mm.` |
| Height hint | `#height-hint` | `Typical range: 300–3000 mm.` |
| Sashes hint | `#sashes-hint` | `Drag sashes in 3D or use sliders (max: front 100%, rear 100%; combined up to 100%).` |
| Front readout | first `.field__value` in `.field` containing `#frontSashOpen` | `0%` |
| Rear readout | `.field__value` in `.field` containing `#backSashOpen` | `0%` |
| Price | `.quote__number` | `18000.00` |
| Canvas | component `canvas` | `role="img"`, `aria-label="3D preview of the window frame"` |
| Quote | `.quote__amount` | `aria-live="polite"`, `aria-atomic="true"` |

**Note on the sashes hint at 65/0:** the same template reads `max: front 100%, rear 35%`. The 0/0 values above are from the default state. The 65/0 case is in U-11's wiring check.

**Source note:** the hint text is taken from `app.html` 152–155 (AUTH-STATIC). Its whitespace is normalised, so the line break in the template does not affect the expected string.

### 4.5 Reconciliation of the review's 31-test starting point

| Review item | Rev5 disposition | Reason |
|---|---|---|
| U-13 (keep) | Kept as U-13 | Unchanged |
| S-03 (keep) | Kept, rewritten per ME-8 | Distinct opening axis |
| S-06 (keep) | Kept, DEFECT label removed | HI-2 |
| S-07 (keep) | Kept, narrowed to rear-first ordering | Over-max write-back is EXISTING (App spec 249 and A6) |
| P-03 (keep) | Kept, rows measured | ME-5 |
| L-10 (keep) | Kept | Unchanged |
| PTR-04, PTR-05, PTR-08, PTR-10, PTR-11 (keep) | Kept | Unchanged |
| PTR-12 (optional) | Kept as NEW | D-4 |
| U-05.10 (corrected) | Kept, content assertion | CR-1 |
| U-05.11 (corrected) | Kept, scoped | ME-1 |
| U-11 (corrected) | Kept, exact strings | ME-3 |
| U-12 (corrected) | Kept, exact assertions | ME-3 |
| P-01 (corrected, merged) | **Retired** | Formula rows are EXISTING (App spec 85, 153). Option independence moved to PRC-01. The 4000×1000 row moved to P-03. |
| U-05.9 (optional) | **Folded into S-07** | Same behaviour |
| D-03 (optional) | **Folded into U-11** | Same file and strings |
| D-08 (optional) | **Folded into P-03** (row e) | Exact arithmetic |
| Added: OPT-01, DIM-01, PRC-01, OPT-02, SES-01…SES-05, SASH-01, SASH-02 | Kept | Eleven additions |
| Added this revision: DIM-02 | New (R6) | Review leaves R6 unassigned |
| Added this revision: FP-01, FP-02 | New (Q3) | Fingerprint in the default suite |

Totals: 30 IDs, 31 declarations, 76 cases. Versus the review's 31: the retired P-01 and the folded U-05.9, D-03 and D-08 are offset by DIM-02, FP-01 and FP-02. The count is justified by coverage, not by a target.

---

## 5. Existing coverage mapping and removed duplicates

### 5.1 Behaviours with no test in Revision 4 that now have one

| Requirement | Revision 5 ID |
|---|---|
| R1 option surface | OPT-01 |
| R2 readout content | U-05.10, U-11 |
| R3 accessibility contract | U-11, U-12 |
| R4 price table, format, option invariance | P-03, PRC-01, FP-01 |
| R5 dimension in-progress | DIM-01 |
| R6 sash state across dimension edits | DIM-02 |
| R7 option change with sash open | OPT-02 |
| R8 zoom across rebuild | SES-01 |
| R9 drag across rebuild | SES-02 |
| R10 pointer boundary clamp | SASH-01 |
| R11 non-finite sash, reset no-op | SASH-02 |
| R12 DPR | SES-03 |
| R13 restore failure | SES-04 |
| R14 teardown edges | SES-05 |

### 5.2 Reachability of the sash divergence (S-06, S-07)

- **A-08 (S-06): simultaneous component input.** Both models are written in one cycle. `syncSashOpenState` applies front priority and clamps rear to `1 − front`. Reachable only by a direct component write that violates the sum. The App UI cannot send that input, because the native `max` of each slider is bound to the complementary maximum and the App clamps before write-back.
- **A-09 (S-07): sequential App input.** Each App setter or input clamps against the other value and writes the clamped value back to the element. Reachable through the UI in both orders.
- **Result.** The two paths can give different final states only for inputs that violate the sum. Such inputs cannot come from the App UI. The divergence is a reachability finding. It is **not** classified as a confirmed defect. Normalisation policy is deferred to M2 (KD-4).

### 5.3 Removed or merged tests

| Removed | Existing assertion that already protects the behaviour |
|---|---|
| P-02 (price unchanged by sash movement) | App spec 249 asserts `18000.00` at 0/0, 65/35, after a clamp and after reset |
| D-09 (second placeholder pair) | App spec 153 computes the formula for several pairs including the minimum and maximum |
| RST-01 (reset disabled at 0/0) | App spec 249 asserts disabled at 0/0 and enabled when open |
| U-05.3 (native max and `aria-valuemax` sync) | App spec 249 asserts `max` equals `aria-valuemax` at 0/0, 65/35 and the fractional state |
| U-05.4 (value and `aria-valuenow` sync) | App spec 249 asserts `value` equals `aria-valuenow` at each step |
| S-05 (rear-first drag direction) | C34 (component spec 2274) drags the rear sash with the real raycaster |
| P-04 (pricing rule labelled as placeholder) | Assertion-free; replaced by the placeholder policy note in §10 |
| G-02a (frame preset in place) | Same test as G-01 (component spec 1680→1757) |
| PTR-12 as originally drafted | **Not removed:** retained as NEW (D-4) |

### 5.4 IDs removed or retired from the earlier matrices

| ID | Disposition |
|---|---|
| P-01 | Retired. Mapped to App spec 85 and 153 (formula rows) and to PRC-01 and P-03 (new rows). |
| P-02, D-09, RST-01, U-05.3, U-05.4, S-05, G-02a | Removed. See §5.3. |
| P-04 | Removed. See §5.3 and §10. |
| G-01 | Retained as EXISTING, anchor corrected to component spec 1680 (title 1757). |
| G-02 (glass) | Retained as EXISTING, anchor corrected to component spec 1820 (title 1862). The earlier 1516 anchor was the hardware-clamp table. |
| G-03 | **Removed as a preset test.** Its behaviour (live geometry bounded at 32) is GEO-01, EXISTING at component spec 1590. |
| S-02 | Retained as EXISTING, component spec 2007–2019 (D-1). |
| S-01 | EXISTING, component spec 1915 (calls `resetSashPositions` at 1989). |
| U-05.1, U-05.2, U-05.5–U-05.8 | EXISTING, App spec 266–352. |
| U-05.6 | EXISTING, App spec 311–329 (widened anchor). Observed values TBR; no value is hard-coded from this specification. |
| KD-6 | No test. See §10.2. |
| D-01, D-02 | EXISTING: component spec 641; 2113. |
| D-03 | Folded into U-11. |
| D-08 | Folded into P-03 row e. |
| D-04 to D-07 | **Not carried forward.** The turn-3 matrix that defined them is not in the worktree and Revision 4 contains no definitions. This revision does not reconstruct their contents. Any re-proposal must go through §3.2 approval. |
| A-01 to A-07 | **Not carried forward.** Same reason as D-04 to D-07. |
| A-08 | Mapped to S-06. |
| A-09 | Mapped to S-07. |
| U-11, U-12, U-13 | Retained with assertion-level definitions (§4.3, §4.4). |

### 5.5 Known limitation

The earlier matrix that defined D-04 to D-07 and A-01 to A-07 is not available in this worktree or in the attachments. Their contents are not inferred. Their withdrawal is a limitation of the record, not a decision on their merit.

---

## 6. Pricing fingerprint procedure

### 6.1 Two separate things

**A. Production pricing characterisation (PRC-01, P-03).** Runs the real App. Reads `.quote__number` text. Does not extract, refactor or copy the formula.

**B. Reference arithmetic fingerprint (FP-01, FP-02).** A pure function in `testing/pricing-grid.helper.ts` that computes an exact reference rounding over the grid and a FNV-1a fingerprint of the result. It replicates the production expression inline. It is **not** an execution of the App.

**Limitation (explicit):** if the production formula changed, FP-01 would not detect it. Only PRC-01 and P-03 would detect a change, and only on the rows they test. The grid documents rounding behaviour; it does not cross-check the App across the grid.

### 6.2 Domain

- Width: integers 300 through 4000 inclusive. 3,701 values.
- Height: integers 300 through 3000 inclusive. 2,701 values.
- Total: 3,701 × 2,701 = **9,996,401** combinations.

### 6.3 Exact algorithm

**Iteration order.** Outer loop over width `w` ascending from 300 to 4000. Inner loop over height `h` ascending from 300 to 3000. Visit every pair once.

**Production value (replicated expression).** `prod = (w * h * 0.015).toFixed(2)`. This is the expression `this._width() * this._height() * 0.015` followed by `toFixed(2)`, which is what the template renders (`app.html` 226). The multiplication is left to right, `(w * h)` first.

**Production cents.** `prodCents = prod` with the decimal point removed. Example: `"1359.01"` gives `"135901"`. Every `toFixed(2)` output has two decimals, so the string is always well formed.

**Reference cents (exact half-up).** The exact price is `w × h × 0.015` dollars, which is `1.5 × w × h` cents. Rounding half-up to an integer number of cents is `floor(1.5·w·h + 0.5)`, which equals `floor((3·w·h + 1) / 2)` in integer arithmetic:

```
refCents = Math.floor((3 * w * h + 1) / 2)
```

All intermediate values are below 2^53 (the largest is 3 × 4000 × 3000 = 36,000,000). No floating point is used for the reference.

**Mismatch.** A pair is a mismatch when `String(refCents) !== prodCents`. Direction: **down** when `Number(prodCents) < refCents`, **up** otherwise.

### 6.4 Serialization and hash

For each pair, in the iteration order of §6.3, form the ASCII record:

```
w + "," + h + "," + refCents + "," + prodCents + "\n"
```

Example: `"301,301,135902,135901\n"`. Digits are written in decimal with no leading zeros. Every character is ASCII, so each character is one byte.

**Hash.** FNV-1a 32-bit, streamed over the records in order:

```
h = 0x811c9dc5                      // offset basis, set once before the first record
for each record, for each character c (as its code, 0–127):
    h = h XOR c                     // 32-bit
    h = (h * 0x01000193) mod 2^32   // prime; in JavaScript: h = Math.imul(h, 0x01000193) >>> 0
output: h as 8 lowercase hex digits, zero-padded
```

Initialisation happens once. There is no per-record reset. The hash runs across all 9,996,401 records as a single stream.

### 6.5 Expected results

These values come from an AUTH-SANDBOX run: a plain-JavaScript port of §6.3–6.4 on Linux with Node v22.23.5, in a scratch directory outside the worktree. The port has the same logic as the TypeScript helper specified in §7.2. The helper itself has not been run.

| Quantity | Expected | Class |
|---|---|---|
| Total pairs | 9,996,401 | AUTH-SANDBOX (also equals 3,701 × 2,701) |
| Mismatches | **1,690,798** | AUTH-SANDBOX; matches the review's independent figure (EXT-EXEC) |
| Mismatch percentage | **16.914%** | AUTH-SANDBOX; matches the review |
| Mismatches down | **1,690,798** | AUTH-SANDBOX |
| Mismatches up | **0** | AUTH-SANDBOX |
| Fingerprint (FNV-1a 32-bit, lowercase hex) | **`c257d4f8`** | AUTH-SANDBOX; **pending independent reproduction** (§6.6) |

Sample mismatches from the sandbox run: `301x301 prod=1359.01 ref=135902`; `301x303 prod=1368.04 ref=136805`; `301x309 prod=1395.13 ref=139514`; `301x311 prod=1404.16 ref=140417`.

Independent check of the same reference values, from the same sandbox: `1200×1000 → 18000.00`, `300×300 → 1350.00`, `4000×3000 → 180000.00`, `4000×1000 → 60000.00`, `1201×999 → 17996.99`, `301×301 → 1359.01`, `333×333 → 1663.34`, `999×1001 → 14999.98`. These are the review's verified values, reproduced.

### 6.6 Reconciliation of candidate `606b9839`

- The candidate `606b9839` is **retired**. The materials available to the author do not define an algorithm or serialization for it, so it cannot be reproduced or verified.
- The fingerprint defined in §6.3–6.4 gives `c257d4f8`.
- `c257d4f8` is **not verified** until Freebuff reproduces it in the verified environment with the TypeScript helper. If Freebuff gets a different value, implementation stops (§8, step 5).

### 6.7 Runtime and placement gate (Q3)

- **Measurement.** Run `npm test -- --watch=false` three times in the verified environment. Record wall-clock time with `time`, and the Vitest "Duration" line. The median of the three wall-clock times is the criterion.
- **Target.** Below 10.0 s median wall-clock for the default command.
- **Risk.** The Angular build stage alone took about 5.7 s in Freebuff's log (EXT-EXEC), and the tests about 2.3 s. Wall-clock could approach 10 s even without FP-01. This risk is open (§10.3).
- **Fallback (mandatory if the target is not met).** Keep FP-01 and FP-02 as a separate mandatory verification command, not part of the default suite:
  `npx --no-install ng test --watch=false --include src/app/characterisation/pricing-fingerprint.spec.ts`
  The `--include` option is to be verified in the implementation environment before use. If it is not supported, implementation stops and reports the blocker (§8, step 4 gate). No configuration change is made to add a script.

### 6.8 Pass and fail criteria

FP-01 passes only when **all** of the following hold:

1. Total pairs equal `9996401`.
2. Mismatches equal `1690798`.
3. Mismatches down equal `1690798`; mismatches up equal `0`.
4. The fingerprint equals `c257d4f8`.

FP-02 passes only when the two reference rows equal `1800000` and `135902` cents exactly.

A runtime that exceeds the §6.7 target is not a failure of FP-01. It triggers the fallback in §6.7.

### 6.9 Runtime measurement procedure

1. Confirm the baseline first (§8, steps 1–3).
2. Run the default command three times, recording wall-clock and the Vitest duration.
3. Run FP-01 alone with the fallback command, three times, recording its duration.
4. Record all six numbers as TBR in `docs/p2-m0-baseline.md`, with the environment.

### 6.10 Helper requirements

- No imports of any kind. The helper depends only on `Math`, `String`, `Number` and plain arrays. This keeps it runnable as a standalone TypeScript file and avoids `@types/node`.
- No `node:` imports, no `process`, no `import.meta`. These would require Node typings that the app and spec configurations do not provide.
- Only erasable TypeScript syntax (type annotations are allowed; no `enum`, `namespace` or parameter properties), so Node's built-in type stripping can run it.
- Exports one function, `computePricingGrid()`, returning `{ total, mismatches, down, up, fingerprint }`.

### 6.11 Standalone run command (to be verified at implementation)

```
node --input-type=module -e "const m = await import('./testing/pricing-grid.helper.ts'); console.log(JSON.stringify(m.computePricingGrid()));"
```

Node 22.23.5 type-stripping has been observed by reviewers for a static `import` of a `.ts` file with an explicit extension. This dynamic-import form is not verified. If it fails, the blocker is recorded and the Vitest fallback in §6.7 is used. Neither form changes configuration.

---

## 7. Exact file allocation

### 7.1 Canonical allocation table

Every ID appears in exactly one file. Every file listed here is new.

| File | IDs | Declarations | Cases |
|---|---|---|---|
| `src/app/characterisation/app.dom-strings.spec.ts` | OPT-01, U-11, U-12, DIM-01 | 4 | 8 |
| `src/app/characterisation/app.pricing.spec.ts` | PRC-01, P-03 | 2 | 25 |
| `src/app/characterisation/app.slider-characterisation.spec.ts` | U-05.10, U-05.11, S-07, DIM-02, [INT-01 conditional] | 4 | 4 |
| `src/app/characterisation/window-preview-3d.pointer.spec.ts` | PTR-04, PTR-05, PTR-08, PTR-12 | 4 | 4 |
| `src/app/characterisation/window-preview-3d.drag.spec.ts` | PTR-10, PTR-11, SASH-01 | 3 | 4 |
| `src/app/characterisation/window-preview-3d.sash-sync.spec.ts` | S-06, SASH-02 | 2 | 2 |
| `src/app/characterisation/window-preview-3d.clearance.spec.ts` | S-03 | 1 | 8 |
| `src/app/characterisation/window-preview-3d.option-sash.spec.ts` | OPT-02 (frame, glass) | 2 | 9 |
| `src/app/characterisation/window-preview-3d.lifecycle.spec.ts` | U-13, L-10, SES-01, SES-02, SES-03, SES-04, SES-05 | 7 | 9 |
| `src/app/characterisation/pricing-fingerprint.spec.ts` | FP-01, FP-02 | 2 | 3 |
| **Subtotal** | | **31** | **76** |

Note on the counts: `app.slider-characterisation.spec.ts` shows 4 declarations and 4 cases for U-05.10, U-05.11, S-07 and DIM-02 (each one declaration, one case). INT-01 is excluded from the subtotal.

### 7.2 Helper files (root-level `testing/`, outside `src/`)

| File | Purpose | Imports |
|---|---|---|
| `testing/three-preview.helper.ts` | Fake renderer, fake environment, `MockResizeObserver`, `MockIntersectionObserver`, `mockAnimationFrames`, scene traversal helpers. Written fresh to mirror the existing spec harness patterns. | `vi` from `'vitest'` (explicit) |
| `testing/browser-mocks.helper.ts` | `clientWidth`/`clientHeight` stubs; pointer capture stubs (`setPointerCapture`, `releasePointerCapture`, `hasPointerCapture`); `devicePixelRatio` override with restore; console spies for U-13. | `vi` from `'vitest'` (explicit) |
| `testing/pricing-grid.helper.ts` | Pure reference grid and FNV-1a fingerprint (§6). Self-contained. | None |

The helpers are **new code** that mirrors the patterns used in the existing specs. No code is extracted from, moved out of, or edited in an existing spec.

### 7.3 Placement verification (implementation-time gate, not a verified fact)

HI-1 and the previous B-7 uncertainty are resolved by this layout, **subject to verification**:

- `tsconfig.app.json` includes `src/**/*.ts` and excludes `src/**/*.spec.ts`. A file under root `testing/` does not match `src/**`, so it is not in the application program. The reviewers' listing of `src/testing/` shows that a file under `src/` **is** included. The root layout is expected to avoid this, but has not been run.
- `tsconfig.spec.json` includes `src/**/*.d.ts` and `src/**/*.spec.ts`. Helpers are reached only by import from specs.
- `@angular/build:unit-test` discovers `**/*.spec.ts` under `src/`. The helper filenames end in `.helper.ts` and are outside `src/`, so they are not discovered as suites.

**Gates (must pass before any NEW test is written):**
1. `npx tsc -p tsconfig.app.json --noEmit --listFiles` lists no path under `testing/`.
2. `npx --no-install ng build` exits 0 after the three helpers exist, and the emitted `dist/` contains no helper marker string (the helpers each contain a unique marker comment `M0-HELPER-MARKER-<name>`; grep `dist/` for each marker; zero matches).
3. A specs-only smoke import: a temporary spec that imports `testing/three-preview.helper.ts` runs and passes under `ng test`, then is deleted. Record the outcome in the baseline record. This is a verification step, not a permanent test.

**If any gate fails,** the implementer stops and reports the blocker. The implementer does not edit `tsconfig`, `angular.json` or any other configuration (§11).

---

## 8. Implementation sequence

Each step ends with a recorded result. A failed gate stops the sequence.

| Step | Action | Record |
|---|---|---|
| 0 | Verify worktree path, branch `feature/p17-code-review`, HEAD `475951b`, Node v22.23.5, npm 10.9.9. Record `git status --porcelain -uall` and `git stash list`. Preserve all untracked `docs/`. | Pre-implementation Git state |
| 1 | If `node_modules` is absent, run `npm ci`. Confirm `package.json` and `package-lock.json` are unchanged (`git diff --quiet -- package.json package-lock.json`). | Install log; zero manifest changes |
| 2 | Run `npm test -- --watch=false` three times. Expect 75 passed. Record counts and timings. | Three logs in `docs/evidence/p2-m0-baseline-*.log` |
| 3 | Run `npm run build` once. Record `main`, `styles` and component style sizes and the two warnings. | Build log; sizes |
| 4 | Create the three helpers in `testing/`, with marker comments and no test. Run gates in §7.3 (items 1, 2, and 3 as a temporary spec). If the Vitest fallback command in §6.7 is needed, verify its `--include` option now. | Gate logs; go / no-go decision |
| 5 | Verify the fingerprint: run the standalone command in §6.11 (or, if it fails, the TypeScript helper through a temporary spec). Expect `total 9996401`, `mismatches 1690798`, `down 1690798`, `up 0`, fingerprint `c257d4f8`. **Mismatch in any value stops implementation.** | Fingerprint log |
| 6 | Write the NEW spec files in the order of §7.1: `pricing-fingerprint`, `app.pricing`, `app.dom-strings`, `app.slider-characterisation`, `window-preview-3d.sash-sync`, `window-preview-3d.drag`, `window-preview-3d.pointer`, `window-preview-3d.clearance`, `window-preview-3d.option-sash`, `window-preview-3d.lifecycle`. After each file, run it alone and record the result. Any failing NEW test is reported, not fixed by production edits (Q1). | Per-file logs |
| 7 | Gate the INT-01 decision (§4.3.6). Add it only if the gate passes. | Decision note |
| 8 | Run the full suite three consecutive times. Expect 75 + 76 = 151 passed (plus INT-01 if added). Record counts and runtimes; apply the §6.7 criterion. | Three full logs |
| 9 | Run `npm run build` with exit code 0. Compare sizes with step 3. Investigate any new warning or growth beyond the two baseline warnings. | Build log; size comparison |
| 10 | Run the checks in §9 (git gates). Write `docs/p2-m0-baseline.md` from the measured results only. Do not commit. | Baseline record; gate results |
| 11 | Hand to Freebuff for independent verification (§9.2). | Freebuff review |
| 12 | Obtain explicit user authorisation (Q5). Commit only after authorisation. Push only if separately authorised. | Commit reference |

Stop conditions: any change to a forbidden file (§11); a fingerprint mismatch (step 5); a failing existing test (step 2 or 8); a new warning that is not in the baseline (step 9); a helper gate failure (step 4).

---

## 9. Completion checklist and gates

Status is pending for every item. Each gate names its command and the evidence it must produce.

### 9.1 Mandatory gates

| # | Gate | Command or check | Pass condition |
|---|---|---|---|
| 1 | Branch, baseline, runtime and locked dependencies | `git rev-parse --abbrev-ref HEAD`; `git rev-parse HEAD`; `node -v`; `npm -v`; lockfile diff | `feature/p17-code-review`; `475951b…`; v22.23.5; npm 10.9.9; zero lockfile changes |
| 2 | Pre-implementation Git status, including untracked files | `git status --porcelain -uall`; `git stash list` | Recorded; stash unchanged |
| 3 | All 75 original tests unchanged | `git diff --name-only 475951b -- src/app/app.spec.ts src/app/window-preview-3d/window-preview-3d.component.spec.ts` | No output |
| 4 | Full suite runs | `npm test -- --watch=false` | Exit 0 |
| 5 | Full suite passes three consecutive times | three runs of step 4 | All three exit 0 |
| 6 | Executed counts and runtimes recorded | Vitest summary lines and `time` | Counts match §7.1 and §4.3.8 (151 expected, or 152 with INT-01); runtimes recorded |
| 7 | Fingerprint verified | §6.11 command or temporary spec | `1690798` mismatches; `c257d4f8`; Freebuff reproduction (gate 18) |
| 8 | Production build exits 0 | `npm run build` | Exit 0 |
| 9 | Bundle sizes compared with baseline | Build log | Recorded against `875.72 kB`, `7.05 kB`, `196.56 kB` |
| 10 | Two existing budget warnings permitted; new warnings investigated | Build log | No warning beyond the two baseline warnings, or each is investigated and recorded |
| 11 | Helpers excluded from application compilation and output | §7.3 gates 1 and 2 | No `testing/` path in `tsc --listFiles`; zero marker matches in `dist/` |
| 12 | Whitespace check | `git diff --check` | Exit 0 |
| 13 | Tracked changes | `git diff --name-only 475951b` | Empty |
| 14 | All changes including untracked | `git status --porcelain -uall` | Only the allow-list in §9.3 and pre-existing `docs/` |
| 15 | Compare against allow-list | Script or manual comparison of gate 14 output with §9.3 | Exact match |
| 16 | No production, existing test, dependency or configuration change | Gates 13 and 14 with allow-list | Pass |
| 17 | Baseline record complete | `docs/p2-m0-baseline.md` | Every TBR field filled from an actual run; none inferred |
| 18 | Freebuff independent verification | §9.2 | Written review; blocking findings resolved |
| 19 | User authorisation before commit | Explicit instruction from the user | Recorded before any `git commit` |

### 9.2 Freebuff handoff

Freebuff receives: the worktree at the implementation state; this specification; the baseline record; the evidence logs. Freebuff does not receive the implementer's conclusions.

Freebuff must:
1. Reproduce gates 4–9 and 11–16 independently.
2. Reproduce the fingerprint `c257d4f8` and mismatch count `1690798` with the TypeScript helper.
3. Check that every ID in §7.1 appears in exactly one file and that no ID is missing.
4. Check that DEFECT-LABELLED rows are only P-03 rows b and d.
5. Check that no executed result is stated without a corresponding log.
6. Report findings as blocking or non-blocking.

### 9.3 Permitted new files (allow-list)

Specs (10):
- `src/app/characterisation/app.dom-strings.spec.ts`
- `src/app/characterisation/app.pricing.spec.ts`
- `src/app/characterisation/app.slider-characterisation.spec.ts`
- `src/app/characterisation/window-preview-3d.pointer.spec.ts`
- `src/app/characterisation/window-preview-3d.drag.spec.ts`
- `src/app/characterisation/window-preview-3d.sash-sync.spec.ts`
- `src/app/characterisation/window-preview-3d.clearance.spec.ts`
- `src/app/characterisation/window-preview-3d.option-sash.spec.ts`
- `src/app/characterisation/window-preview-3d.lifecycle.spec.ts`
- `src/app/characterisation/pricing-fingerprint.spec.ts`

Helpers (3):
- `testing/three-preview.helper.ts`
- `testing/browser-mocks.helper.ts`
- `testing/pricing-grid.helper.ts`

Evidence (new files only, under `docs/evidence/`, named `p2-m0-*`):
- `docs/evidence/p2-m0-baseline-*.log`, `p2-m0-fingerprint-*.log`, `p2-m0-run-*.log`, `p2-m0-build-*.log`

Baseline record (committed only under gate 19):
- `docs/p2-m0-baseline.md`

Total new source and test files: 13. Pre-existing `docs/` and its contents are preserved and unchanged.

### 9.4 Forbidden paths

- `src/app/app.ts`, `src/app/app.html`, `src/app/app.css`, `src/app/app.spec.ts`, `src/app/window-preview-3d/window-preview-3d.component.ts`, `src/app/window-preview-3d/window-preview-3d.component.html`, `src/app/window-preview-3d/window-preview-3d.component.css`, `src/app/window-preview-3d/window-preview-3d.component.spec.ts`, and any other existing file under `src/`.
- `package.json`, `package-lock.json`, `angular.json`, `tsconfig*.json`, any Vitest or build configuration, `.gitignore` (unless the build requires it and that is reported first).
- `public/`.
- Existing `docs/` files, including `docs/p17-independent-code-review.md`, `docs/p17.1-qa-report.md` and `docs/p17.1-regression-test-plan.md`.
- The stash.

---

## 10. Known issues and deferred decisions

### 10.1 Known issues (characterised, not fixed)

| ID | Issue | Treatment in M0 | Deferred to |
|---|---|---|---|
| KD-1 | Price is the placeholder `width × height × 0.015`. Displayed without a currency code. | Characterised (PRC-01, P-03). Labelled as placeholder policy (Q2). | M3 |
| KD-2 | `toFixed(2)` rounds 1,690,798 of 9,996,401 integer pairs (16.914%) down relative to exact half-up. Never up. | P-03 rows b and d (DEFECT-LABELLED). FP-01 records the statistic. | M3 (Q2) |
| KD-3 | `resetSashPositions` and `resetCameraFraming` are not wired to any template event. | Preserved (Q6). Called directly only in SASH-02 and existing tests. | M2 or M4 |
| KD-4 | Simultaneous component input and sequential App input can give different results for sum-violating inputs. Not reachable from the App UI. | S-06 and S-07. Not classified as a defect (§5.2). | M2 (normalisation policy) |
| KD-5 | Slider ARIA coverage gap in the test suite (not in the source). `aria-valuetext` is present but unasserted. | Closed by U-05.10 and U-05.11. | Closed in M0 |
| KD-6 | Reset button enablement depends only on the App's sash percentages (`app.html` 158–166). | No new test. Existing App spec 249 asserts disabled at 0/0 and enabled when open. The "not on 3D state" property is structural: the button reads only App signals. Explicit deferral (§10.2). | Not scheduled |
| F-2 | Drag-direction sign flip near dead-on. | Documented; not weakened by tests. | Later milestone |
| F-5 | Bundled C34 test cannot be split in M0 (existing test edits prohibited). | Deferred. Requires separate authorisation. | Separate authorisation |
| F-6 | Upstream `OrbitControls` `TypeError` with concurrent non-touch pointers. | Documented; not weakened by tests. | Upstream or later milestone |

### 10.2 Explicitly deferred decisions

- **KD-6 closed without a test.** Justification: the button's disabled expression reads only `frontSashPercent` and `backSashPercent` (App state). The 3D component has no path into it. The property is therefore structural, and App spec 249 covers the states that matter. Deferring it does not leave an allocated ID without assertions, because no ID is allocated.
- **Structural budget for 3D totals.** The existing suite hard-codes 49 meshes, 34 instanced meshes, 119 instances, 6,424 triangles, 32 geometries and 6 materials. A later milestone that legitimately changes geometry must update these constants in one reviewed change. They must not be removed. This is a rule for future work, not an M0 change.
- **Assertions reading private state.** Narrow reads are limited to: session `mode` (PTR-10), `intersectDragPlane` (PTR-11), `resetSashPositions` (SASH-02), `scene` after destroy (SES-05), and `maxSashTravelM` (existing). New tests must not add other private reads without an entry here.
- **Placeholder policy.** The rounding and coefficient policy (KD-1, KD-2) is deferred to M3. M0 does not choose a policy and does not change the formula.

### 10.3 Open risks

- **Wall-clock budget.** The Angular build stage alone takes about 5.7 s (EXT-EXEC). The 10 s target applies to the whole default command (§6.7).
- **Build headroom.** `src/app/app.css` is 7.05 kB against a 4 kB warning and an 8 kB error budget, leaving about 0.95 kB before the hard error (EXT-EXEC). The initial bundle is 875.72 kB against a 500 kB warning and a 1 MB error. M0 adds no production CSS, but any later milestone must budget against these numbers.
- **Unverified inference.** `git diff` does not show untracked files. Gate 14 is the authoritative check.
- **Environment reproducibility.** The verified runtime is Node v22.23.5. Node 22's type-stripping default is relied on for §6.11. No minimum Node version is established.

---

## 11. Implementation constraints

**M0 is characterisation and baseline documentation only.**

Prohibited, with no exceptions in M0:
- Production source changes.
- Existing test modifications, including splitting, reorganising or moving C34.
- Configuration changes (`package.json`, `package-lock.json`, `angular.json`, `tsconfig*.json`, any Vitest or build configuration).
- Dependency additions or upgrades.
- Pricing or validation refactoring.
- New product features.
- Geometry changes.
- M1 or later implementation.
- Changes to previous QA evidence.
- Stash modification.
- Unauthorised commit or push.

Permitted: only the files in §9.3.

If the layout in §7.3 fails, the implementer stops and reports the blocker. The implementer does not edit configuration to make it pass.

The worktree is `C:\Users\sovan\Downloads\Code\windowcraft-ai1` on `feature/p17-code-review`, at `475951b`. Pre-existing untracked documentation is preserved.

---

## 12. Independent QA handoff

Covered in §9.2. In summary: Freebuff verifies the gates and the fingerprint, checks the allocation and labels, and reports findings as blocking or not. Antigravity implements. The author does not run the suite and does not claim execution results.

---

## 13. Reconciliation registers

### 13.1 Finding-resolution register (24 findings)

| ID | Sev | Finding | Resolution in Rev5 | Where |
|---|---|---|---|---|
| CR-1 | Critical | `U-05.10` asserted `aria-valuetext` absent | Content assertion with exact strings at 0/0 and 65/0. Source verified (`app.html` 126, 148). | §4.3.1 |
| CR-2 | Critical | Verification run had no runner; file layout could not run | Self-contained `testing/pricing-grid.helper.ts`; standalone command §6.11; Vitest fallback §6.7; gates to verify both | §6, §7.2 |
| HI-1 | High | `src/testing/` is type-checked by the app build | Helpers moved to root `testing/`; gates in §7.3 verify exclusion; the reviewers' `src/testing/` result is cited | §7.3 |
| HI-2 | High | `S-06` labelled DEFECT-LABELLED against the rest of the document | Label removed; KD-4 and §5.2 say "not a defect" | §4.3.5, §5.2, §10.1 |
| HI-3 | High | `OPT` anchors wrong | G-01 → 1680 (title 1757); G-02 → 1820 (title 1862); G-03 removed, GEO-01 → 1590 | §4.2, §5.4 |
| HI-4 | High | `S-02` cited 2007 as a travel table | **Disputed.** Rows assert `maxSashTravelM` at 2019. S-02 is EXISTING. | §2.4 D-1; §4.2 |
| HI-5 | High | `<select>` surface unaddressed | OPT-01 with exact values, order, defaults, change path, and label association | §4.3.2 |
| HI-6 | High | Seven NEW tests duplicated existing assertions | Seven removed with mapping, plus G-02a | §5.3 |
| HI-7 | High | Checklist could not see untracked files | Gates 13–15 use `git status --porcelain -uall` and an allow-list; `git diff` alone is not sufficient | §9.1 |
| ME-1 | Medium | `U-05.11` mislabelled DEFECT; `inputmode` scope unclear | Label removed; `inputmode` scoped to `#frontSashOpen`, `#backSashOpen` (absent) and `#width`, `#height` (numeric) | §4.3.1 |
| ME-2 | Medium | KD-5 claimed `aria-valuetext` absent | KD-5 rewritten as a test gap; closed | §10.1 |
| ME-3 | Medium | U-11, U-12, U-13 lacked assertion-level definitions | Full definitions with exact strings | §4.3.1, §4.4, §4.3.6 |
| ME-4 | Medium | D-04–D-07 and A-01–A-07 unreconciled | Not carried forward; limitation stated, no contents invented; A-08 → S-06; A-09 → S-07 | §5.4, §5.5 |
| ME-5 | Medium | Option independence absent; ties TBR | PRC-01 (20 cases); P-03 with measured rows | §4.3.4 |
| ME-6 | Medium | P-04 asserted nothing | Removed; placeholder policy documented in §10.2 | §5.3, §10.2 |
| ME-7 | Medium | No build item; no repeated-run item; budgets already exceeded | Gates 8–10; three-run gate 5; budget numbers stated | §9.1, §10.3 |
| ME-8 | Medium | S-03 overlapped the existing 2007 table | Rewritten to distinguish the opening axis | §4.3.5 |
| ME-9 | Medium | KD-6 had no ID and no test | Explicit deferral with reason; no ID allocated | §10.2 |
| LO-1 | Low | Reviewed file not at requested path | Rev5 is at `scratchpad/src/docs/p2-m0-implementation-spec-rev5.md`; Revision 4 remains at its previous location; the worktree has no spec file | Document header; §13.3 |
| LO-2 | Low | KD-5 anchor stopped before `aria-describedby` | Anchor widened to `app.html` 120–150 | §2.3 |
| LO-3 | Low | U-05.6 anchor stopped before the assertions | Anchor widened to App spec 311–329 | §5.4 |
| LO-4 | Low | Slider `value` read as an attribute | Read through the DOM `.value` property; no `getAttribute('value')` anywhere in M0 | §4.3, §8 |
| LO-5 | Low | PTR-12 possibly duplicated C33 | Checked: no release-count assertion in 2166–2273; retained as NEW | §4.3.5, §2.4 D-4 |
| LO-6 | Low | G-02a and G-01 were the same test | Merged into G-01 | §5.3 |

### 13.2 Blocking corrections (review §8.1, items 1–11)

| # | Correction | Rev5 action | Where |
|---|---|---|---|
| 1 | U-05.10 content assertion; KD-5 wording | Done | §4.3.1; §10.1 |
| 2 | Verification runner | Specified (§6.7, §6.11) with gates | §6 |
| 3 | HI-1: type-checked, not bundled | Stated as expected, with gates to verify; no claim of verified | §7.3 |
| 4 | HI-2: remove DEFECT label from S-06 | Done | §4.3.5 |
| 5 | HI-3: G-01 → 1680, G-02 → 1820, G-03 re-anchored or removed, G-02a merged | Done (G-03 removed as a preset test; behaviour retained as GEO-01) | §5.4 |
| 6 | HI-4: S-02 | EXISTING; disputed reasoning recorded | §2.4 D-1 |
| 7 | HI-5 / R1: option surface | OPT-01 | §4.3.2 |
| 8 | HI-6: delete seven duplicates | Done, mapped | §5.3 |
| 9 | HI-7: git status allow-list | Done | §9.1, §9.3 |
| 10 | ME-7: build and repeat items | Done | §9.1 |
| 11 | ME-5, ME-6, ME-9: option independence, tie values, P-04, KD-6 | Done | §4.3.4, §5.3, §10.2 |

### 13.3 Non-blocking corrections (review §8.2)

| Item | Action |
|---|---|
| U-11, U-12, U-13 assertion lists | §4.3.1, §4.4, §4.3.6 |
| D-04–D-07, A-01–A-07 | Stated as not carried forward; contents unavailable (§5.5) |
| ME-1 label and scope | §4.3.1 |
| LO-2, LO-3 anchors | §2.3, §5.4 |
| LO-4 slider `value` | §4.3, §8 |
| LO-1 canonical path | §0 and this register |
| S-03 wording | §4.3.5 |

### 13.4 Coverage audit recommendations R1–R14

| R | Gap | Rev5 ID | Status |
|---|---|---|---|
| R1 | Option surface | OPT-01 | Covered |
| R2 | Readout content | U-05.10, U-11 | Covered |
| R3 | Accessibility contract | U-11, U-12 | Covered |
| R4 | Price table, format, option invariance | P-03, PRC-01, FP-01 | Covered (6-digit total EXISTING at App spec 153) |
| R5 | Dimension in-progress contract | DIM-01 | Covered |
| R6 | Sash state across dimension edits | DIM-02 | Covered |
| R7 | Option change with sash open | OPT-02 | Covered |
| R8 | Zoom across rebuild | SES-01 | Covered |
| R9 | Drag across rebuild | SES-02 | Covered |
| R10 | Pointer boundary clamp | SASH-01 | Covered |
| R11 | Non-finite sash, reset no-op | SASH-02 | Covered |
| R12 | Device pixel ratio | SES-03 | Covered |
| R13 | Restore failure | SES-04 | Covered |
| R14 | Teardown edges | SES-05 | Covered |

The audit's split of bundled C34 is not done in M0 (F-5). Middle-button rejection, pass-through, foreign-capture loss, projection thresholds, console cleanliness and camera-after-orbit are covered by PTR-04, PTR-05, PTR-08, PTR-10, PTR-11, U-13 and L-10.

---

## 14. Remaining blockers, uncertainties and limitations

### 14.1 Blockers before implementation

| ID | Blocker | Owner |
|---|---|---|
| B-1 | Freebuff must reproduce fingerprint `c257d4f8` and mismatch count `1690798` in the verified environment. Implementation stops if it does not. | Freebuff |
| B-2 | User approval of decisions Q1–Q6 (§3.2). | User |
| B-3 | Gate §7.3 (helper placement) must pass in the implementation environment. Not verified. | Implementer |
| B-4 | Gate §6.7 (runtime) and the `--include` fallback must be verified. The 10 s target is not yet measured. | Implementer |
| B-5 | Gate §6.11 (standalone command) must be verified. | Implementer |
| B-6 | Gate for S-07 (App spec 249 must not already assert the rear-first case). | Implementer |
| B-7 | Gate for INT-01 (feasibility). | Implementer |

### 14.2 Uncertainties

| ID | Uncertainty | Handling |
|---|---|---|
| U-1 | Expected values in DIM-02 (slider maxima after width change, price `36000.00`) are derived, not measured. | Re-derive from the App getters before the test is written. The derived values are not authoritative. |
| U-2 | `Infinity → 0` for sash inputs follows from `clampUnit`, read by the author; the reviewers proposed the same value. | Re-check at implementation (SASH-02). |
| U-3 | The existing assertion coverage claims in §4.2 and §5.3 come from reviewer static reading (EXT-STATIC), except the anchors re-checked in §2.3. | The implementer re-checks each cited anchor before relying on it. |
| U-4 | The sandbox fingerprint port is plain JavaScript; the TypeScript helper is unverified. | B-1. |
| U-5 | The observed U-05.6 values and all baseline timings are TBR. | Recorded in §8 step 2 and step 8. |
| U-6 | DEVICE items cannot be assessed from source. | Left open. |
| U-7 | Line anchors are for `475951b` and may move if the tree changes. | Re-check before implementation. |
| U-8 | The 78/78 figure is explained by the reviewers' logs, which the author has not seen. | Accepted as EXT-EXEC. |
| U-9 | The `node -e` dynamic import of a `.ts` file is unverified. | B-5. |

### 14.3 Contradictions

| ID | Contradiction | Resolution |
|---|---|---|
| C-1 | Review HI-4 says S-02's table is not a travel table; the file shows it asserts travel values. | Author's reading adopted (§2.4 D-1). Freebuff to confirm. |
| C-2 | Review: "same tie in opposite directions." Measured: all mismatches are down. | Refined wording (§2.4 D-3). |
| C-3 | Freebuff audit: C33 has a release spy; the file shows no release-count assertion in its range. | PTR-12 retained (§2.4 D-4). |
| C-4 | Freebuff audit recommends adding tests to existing files; the user's constraints forbid editing existing tests. | The user's constraints govern. New files only (§7). |
| C-5 | Review says the 1.63 s grid runtime is fine; the Angular build stage plus tests already approach 10 s wall-clock. | The gate in §6.7 measures wall-clock, not the grid alone. Open risk §10.3. |

### 14.4 Limitations of this specification

- Nothing in this document is an execution result from the worktree. The author did not run the suite or the build.
- jsdom does not verify real GPU rendering, physical pointer capture, touch hardware, foreground-window resize, live context-menu behaviour, or assistive-technology announcements. DEVICE items remain open after M0.
- The grid checks rounding arithmetic, not the App. Production pricing is checked by PRC-01 and P-03 only.
- The earlier matrix defining D-04–D-07 and A-01–A-07 is unavailable.

---

## 15. Final implementation readiness assessment

**Verdict: READY FOR SPECIFICATION REVIEW. NOT READY FOR IMPLEMENTATION.**

Implementation may begin only when all of the following hold:
1. Freebuff reproduces `c257d4f8` and `1690798` in the verified environment (B-1).
2. The user approves Q1–Q6 (B-2).
3. The helper gates (§7.3) pass (B-3).
4. The runtime gate and the `--include` fallback are verified (B-4).
5. The standalone command (§6.11) is verified, or the Vitest fallback is confirmed as the mandatory alternative (B-5).

What is ready now:
- The matrix is complete for every review finding (§13.1), blocking correction (§13.2) and coverage recommendation (§13.4).
- Every NEW test has an ID, file, requirement, setup, action, expectations, existing-coverage comparison, mocks, cleanup and limitations, at the level required by the attachment (§4.3, §4.4).
- The file allocation is canonical and every ID appears once (§7.1).
- The fingerprint procedure is fully specified and has a pass criterion (§6).
- The completion gates are executable commands with pass conditions (§9).

What is not ready:
- The fingerprint is not independently reproduced.
- The helper placement is expected to avoid the application build, but has not been verified.
- The 10 s runtime target has not been measured.
- Four NEW tests depend on gates (S-07, INT-01, DIM-02 values, SASH-02's `Infinity` reading).

**No M0 implementation has been performed. No command has been executed in the worktree by the author. No commit or push has been made.**
