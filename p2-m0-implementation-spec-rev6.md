# WindowCraft P2 M0 — Implementation Specification, Revision 6

**Status:** Approved decisions Q1–Q6 applied. Ready for hand-over to the implementation agent (Antigravity) subject to the implementation-time gates in §7.4. No M0 code has been written. No M0 result is recorded in this document.
**Supersedes:** Revision 5 (`p2-m0-implementation-spec-rev5.md`) in full.
**Baseline:** commit `475951beb55ea1842b17a15744cc69577d7bbc7d`, *Complete P1.7.1 sash interaction and accessibility fixes*.
**Worktrees (as reported by the reviewers, not verified by this author):**

| Role | Worktree | Branch | HEAD observed |
|---|---|---|---|
| Implementation (Antigravity) | `C:\Users\sovan\Downloads\Code\windowcraft-ai1` | `feature/p17-code-review` | `475951b` (technical preflight, 6 Dec 2026) |
| Independent QA (Freebuff) | `C:\Users\sovan\Downloads\Code\windowcraft-ai2` | `feature/p17-qa-review` | `475951b` (final preflight, 6 Dec 2026) |
| Architecture (Claude) | `C:\Users\sovan\Downloads\Code\windowcraft-ai3` | not stated | not stated |

This author has **no access** to the local Windows worktrees. Every local fact below is attributed to the reviewer who reported it, and any fact that still needs local confirmation is listed in §7.4.

---

## 1. Executive summary

M0 adds characterisation tests and one baseline record for the P1.7.1 baseline. It changes no production source, no existing test, no configuration and no dependency.

Both preflight reviews returned CONDITIONALLY READY. Revision 6 applies the owner's approved decisions and the ten mandatory corrections (C01–C10):

- **Fingerprint** is moved out of the ordinary suite into a separate mandatory suite at `testing/pricing-fingerprint.spec.ts`, with a 60-second test-local timeout. The 10-second runtime gate is removed; actual timings are recorded instead.
- **S-07 is withdrawn.** Its existing-coverage gate failed: `app.spec.ts` lines 283 and 305 already cover the behaviour.
- **OPT-02** drops its two unchanged default-preset rows. Seven meaningful material-transition cases remain.
- **SES-03** is redefined as three meaningful DPR cases.
- **INT-01 is included**, using the real `THREE.Raycaster` and a 600×320 canvas fixture.
- **SES-01 and SES-05** are corrected, and the private-access register is extended.

**Final counts (expected, not executed):**

| Quantity | Before M0 | Added in M0 | After M0 |
|---|---|---|---|
| Declarations | 42 | 31 | 73 |
| Executed cases | 75 | 74 | 149 |
| Ordinary suite (`npm test -- --watch=false`) | 75 cases | 71 | **146 cases** |
| Separate fingerprint suite | — | 3 | **3 cases** |

The arithmetic is reconciled in §4.7.

---

## 2. Verified facts and evidence classes

### 2.1 Evidence classes

| Class | Meaning |
|---|---|
| **EXT-EXEC** | Command execution reported by an external agent, in that agent's worktree. Not reproduced by this author. |
| **PF-PROBE** | Preflight probe run by a reviewer in its worktree, with temporary files since deleted. Preflight evidence only; it is **not** implementation evidence. |
| **AUTH-STATIC** | Static source inspection by this author on the `475951b` extraction at `scratchpad/base475/` (no `.git`, no `node_modules`). |
| **AUTH-SANDBOX** | A computation by this author in a sandbox outside any worktree (Linux, Node v22.23.5). Not a worktree result. |
| **TBR** | To be recorded from an actual run during implementation. |

The author has **not** run any command in any worktree. Statements such as "75/75 passes" are EXT-EXEC or PF-PROBE claims, depending on who ran them.

### 2.2 Verified baseline (EXT-EXEC and PF-PROBE)

| Fact | Class | Source |
|---|---|---|
| HEAD `475951b…` on the reviewed branches; subject as above | EXT-EXEC | Both preflights, §1 |
| Tracked diff empty; only `?? docs/` untracked | EXT-EXEC | Both preflights |
| `stash@{0}` "Freebuff P1.7.1 verified revision B backup" present and untouched | EXT-EXEC | Both preflights |
| Node v22.23.5; npm 10.9.9 | EXT-EXEC | Both preflights |
| `npm ci`: 301 packages, 0 vulnerabilities, no manifest or lockfile change | EXT-EXEC | Technical readiness §10.2 |
| `npm test -- --watch=false`: 75/75 (11 App, 64 component); three consecutive runs | EXT-EXEC | Final preflight §1.2 |
| Baseline wall-clock, three runs: 14.3 s (cold), 9.8 s, 9.5 s; median 9.80 s | EXT-EXEC | Final preflight §1.2 |
| Vitest `Duration` for the baseline: 3.68 s, 2.15 s, 2.12 s | EXT-EXEC | Final preflight §1.2 |
| Angular build and startup take about 7.5 s before Vitest starts on warm runs | EXT-EXEC | Final preflight §1.2 |
| `ng build` exit 0; `main` 875.72 kB (196.56 kB transfer); `app.css` 7.05 kB; two budget warnings | EXT-EXEC | Technical readiness §10.2; Freebuff review ME-7 |
| 78/78 = 75 committed tests plus 3 temporary probes, since deleted | EXT-EXEC | Freebuff review §1.2 |

### 2.3 Source anchors re-checked by the author (AUTH-STATIC)

| Anchor | Content |
|---|---|
| `app.html` 81–91 | `#frameColor` `<select>`, `(change)` at 85; five options: Anthracite, White, Jet Black, Aluminium Grey, Golden Oak |
| `app.html` 97–106 | `#glassType` `<select>`, `(change)` at 101; four options: Double Glazing, Triple Glazing, Laminated Safety Glass, Tinted Solar Glass |
| `app.html` 47, 67 | `inputmode="numeric"` on `#width` and `#height` |
| `app.html` 40–76 | `label[for]` and `aria-describedby="width-hint"` / `"height-hint"` |
| `app.html` 80, 96, 112, 134 | `label[for]` for `frameColor`, `glassType`, `frontSashOpen`, `backSashOpen` |
| `app.html` 113, 135 | `.field__value` containing `{{ frontSashPercent }}%` and `{{ backSashPercent }}%` |
| `app.html` 126, 148 | `[attr.aria-valuetext]` on both sliders |
| `app.html` 128, 150 | `aria-describedby="sashes-hint"` on both sliders |
| `app.html` 152–155 | `#sashes-hint`: "Drag sashes in 3D or use sliders (max: front {{maxFrontSashPercent}}%, rear {{maxBackSashPercent}}%; combined up to 100%)." |
| `app.html` 180–190 | 2D preview `role="img"`; `aria-label` "Preview of a two-panel sliding window, {width} by {height} millimetres, {frameColor} frame, {glassType}." |
| `app.html` 203–205 | `<figcaption>` "Two-panel slider · {width} × {height} mm · {frameColor} · {glassType}" |
| `app.html` 225 | `<p class="quote__amount" aria-live="polite" aria-atomic="true">` |
| `app.html` 226 | `{{ estimatedPrice.toFixed(2) }}` in `.quote__number` |
| `app.html` 210–217 | `[(frontSashOpen)]` and `[(backSashOpen)]` bound to `<app-window-preview-3d>` (PF-PROBE, technical preflight §3.1) |
| Component template lines 6–7 | canvas `role="img"`, `aria-label="3D preview of the window frame"` |
| Component template line 11 | `<p class="preview-fallback" role="status">` |
| Component `clampMm` ~1898–1903 | non-finite input returns `fallback` |
| Component `clampUnit` 1966–1972 | non-finite input returns **0**; otherwise clamps to [0, 1] (confirmed, final preflight §3) |
| Component `resetSashPositions` 1957–1965 | early return when applied and model values are already 0 (confirmed, final preflight §3) |
| Component `syncSashOpenState` 1997–2022 | both-changed `else` branch at 2013–2016: `nextFront = candidateFront`; `nextBack = min(candidateBack, max(0, 1 − nextFront))` (confirmed, final preflight §3) |
| Component `handleResize(forceRender)` 1905–1945 | DPR guard at 1915–1934; short-circuit when size and clamped ratio are unchanged and `forceRender` is false (confirmed, final preflight §4.3) |
| Component `applyFrameColor` ~954–1000 and `applyGlassType` | return `false` when the preset is already applied; `effect()` requests a render only when the result is `true` (PF-PROBE, technical preflight §3.2) |
| Component spec 2005–2019 | `it.each` rows `{300, 0.049}`, `{1200, 0.499}`, `{4000, 1.899}`; `expect(state.maxSashTravelM).toBeCloseTo(expectedLmaxM, 5)` at 2019 (confirmed, final preflight §3) |
| Component spec 2175 | `releasePointerCapture: vi.fn()` stub; no call-count assertion in 2166–2273 (confirmed, final preflight §3) |
| Component spec 2270 | `pointercancel` dispatched; the only later assertion is `controls.enabled === true` (confirmed, final preflight §3) |
| Component spec 1298–1308 | unknown-preset fallback resolving to the already-applied preset: no render, no scheduled frame (existing guard) |
| App spec 249 (sub-blocks) | front maximum `'100'` asserted at 283 before the rear write; rear set to 60 and clamped to 35 at 302–303; front maximum `'65'` asserted at 305 (confirmed, final preflight §3) |
| `app.ts` | `maxFrontSashPercent = 100 − backSashPercent`; `maxBackSashPercent = 100 − frontSashPercent`; `estimatedPrice = width × height × 0.015` (confirmed, final preflight §3) |

### 2.4 Independently confirmed findings (C07)

| Item | Finding | Source | Consequence |
|---|---|---|---|
| **S-02** | The 2007–2019 table asserts `maxSashTravelM` at 2019. The Freebuff review's HI-4 was wrong. | Final preflight §3 (HI-4) | S-02 is **EXISTING**. |
| **PTR-12** | No release-count assertion for `pointercancel` in 2166–2273. The spy at 2175 is not coverage. | Final preflight §3 (PTR-12) | PTR-12 is **NEW**. |
| **S-07** | `app.spec.ts` 283, 302–303 and 305 already assert the complementary maximum after a rear write. | Final preflight §3 (S-07) | S-07 is **withdrawn** (C03). |
| **DIM-02** | Derived values confirmed: front max 75 = 100 − 25; rear max 55 = 100 − 45; price `"36000.00"`. Clamp chain holds. | Final preflight §3 | DIM-02 values are safe to hard-code. |
| **SASH-02** | `clampUnit` returns 0 for `NaN` and `Infinity`. `resetSashPositions` at 0/0 schedules nothing. | Final preflight §3 | SASH-02 expectations confirmed. |
| **S-06 / S-07 wording** | The simultaneous path is the both-changed `else` branch, not a "front-priority branch". | Final preflight §3 (C-7) | Wording corrected (§4.3.5). |

### 2.5 Measurement variance (recorded, not a gate)

The standalone fingerprint has been timed in four places:

| Measurement | Environment | Time |
|---|---|---|
| Freebuff review §1.2 | Windows, reviewer worktree | 1.63 s |
| Final preflight §2.2 (three runs of its own `fp.ts`) | Windows, `windowcraft-ai2` | 4.78 s, 4.88 s, 5.11 s |
| Author sandbox (AUTH-SANDBOX, plain-JavaScript port, Linux, Node v22.23.5) | Linux sandbox | 2.74 s wall, including Node start-up |
| Final preflight §5.2 inside Vitest (single file) | Windows, Angular runner | 11.6 s and 13.3 s (`Duration`), 5.8 s on the timed-out run |

The variance is host-dependent. **Timings do not gate M0** (C02). They are recorded in the baseline record (§8, Phase 6).

---

## 3. Decision register (owner approved, Revision 6)

| ID | Decision | Revision 6 effect | Status |
|---|---|---|---|
| **Q1** | Characterisation tests must preserve existing baseline behaviour. Do not fix production defects in M0. | All NEW tests pass against unchanged production code. KD-2 and KD-4 are characterised, labelled where DEFECT-LABELLED, and not fixed. | **APPROVED** by project owner |
| **Q2** | Retain the unvalidated 0.015 pricing coefficient until M3. | No test asserts a commercial value. P-03 and PRC-01 document the placeholder. | **APPROVED** by project owner |
| **Q3** | **Revised by owner:** execute the exhaustive pricing fingerprint as a **separate mandatory verification suite**. Rev5 proposed the default suite; the owner has superseded that. | FP-01 and FP-02 are in `testing/pricing-fingerprint.spec.ts`, run only by the separate command (§5.2). The ordinary suite does not discover them. The 10-second gate is removed (C02). | **APPROVED (as revised)** |
| **Q4** | Antigravity implements M0. Freebuff independently verifies it. | §8 is the implementation instruction; §9 is the acceptance criteria. | **APPROVED** |
| **Q5** | Commit and push only after successful verification and explicit user authorisation. | §8 Phase 7 and §9 gate 19. No commit or push is authorised by this document. | **APPROVED** |
| **Q6** | Preserve existing reset methods and compatibility surfaces. | `resetSashPositions` and `resetCameraFraming` are not wired. They are called directly only in the approved tests. | **APPROVED** |

---

## 4. Complete characterisation matrix

### 4.1 Conventions

- **Declaration:** one `it(...)` or `it.each(...)` block. **Case:** one executed row.
- **Status:** EXISTING (cited, not re-tested), NEW (added in M0), or DEVICE (outside jsdom scope).
- **Anchors:** `475951b` line numbers. AUTH-STATIC, EXT-STATIC or PF-PROBE, as stated.
- **Labels:** DEFECT-LABELLED means the test asserts a known defect's current behaviour, with the label in its name and comment. A divergence that is not a defect carries no label.
- **Reads:** all slider values are read through the DOM `.value` property. No test reads `getAttribute('value')`.
- **Mocks** (all test-local, set up in `beforeEach` and restored in `afterEach`): fake `WebGLRenderer` (`WEBGL_RENDERER_FACTORY`), fake environment (`SCENE_ENVIRONMENT_FACTORY`), `MockResizeObserver`, `MockIntersectionObserver`, `mockAnimationFrames()`, canvas `getBoundingClientRect`, `clientWidth`/`clientHeight` on `.preview-container`, and pointer-capture stubs (`setPointerCapture`, `releasePointerCapture`, `hasPointerCapture`) on the canvas via `Object.defineProperty`. These are provided by the helpers in §6.

### 4.2 Existing coverage (cited, not re-tested)

| Requirement | Existing coverage | Status |
|---|---|---|
| Default App render and price text | App spec 85 (`18000.00`) | EXISTING |
| Input forwarding to 3D component | App spec 93 | EXISTING |
| Width, height, colour and glass sync across 2D, 3D and quote | App spec 104 | EXISTING |
| Dimension validation rows (empty, non-numeric, zero, negative, below and above bounds) | App spec 153 (`it.each`, 6 rows, EXT-STATIC) | EXISTING |
| Sash sync, dynamic maxima, half-percent rounding, over-max clamp, reset, price invariance | App spec 249 (sub-blocks 266–352) | EXISTING |
| Sequential App input, rear write clamped and complementary maximum updated (A-09) | App spec 249, lines 283 and 302–305 | EXISTING (replaces S-07, C03) |
| Component dimension clamping | Component spec 641 (table, title 648) | EXISTING |
| Frame preset table (5 rows) and in-place update | Component spec 1680, title 1757 | EXISTING (G-01) |
| Glass preset table (4 rows) and in-place update | Component spec 1820, title 1862 | EXISTING (G-02) |
| Live geometry bounded at 32 across dimension toggles | Component spec 1590 | EXISTING (GEO-01) |
| Hardware clamp boundaries (6 rows) | Component spec 1516, title 1560 | EXISTING |
| Coalescing, preset colours, unknown-preset no-render | Component spec 1197, 1253 | EXISTING |
| Unknown fallback resolving to the already-applied preset: no render | Component spec 1298–1308 | EXISTING |
| Transform-only sash movement | Component spec 1915 (calls `resetSashPositions` at 1989) | EXISTING |
| Coupled sash travel values, 300/1200/4000 mm | Component spec 2007–2019 (asserted at 2019) | EXISTING (S-02) |
| Openings preserved across width resize | Component spec 2113 | EXISTING |
| Drag and cancel; controls restored on `pointercancel` | Component spec 2166–2273 (`pointercancel` at 2270) | EXISTING, except release count (PTR-12) |
| Right-click rejected; multi-pointer owner 11 vs 12; `setPointerCapture` once; `lostpointercapture` releases owner; edge-on near 88.5° | Component spec 2274 and 2415–2455 | EXISTING |
| WebGL fallback; partial-init cleanup | Component spec 333, 355 | EXISTING |
| Environment and tone mapping | Component spec 383, 405, 435 | EXISTING |
| Structure counts (49 meshes, 34 instanced, 119 instances, 6,424 triangles, 32 geometries, 6 materials) | Component spec 450, 1398 | EXISTING |
| Camera framing and damping | Component spec 827, 875 | EXISTING |
| Resize and zoom preservation on ordinary resize | Component spec 912, 954, 991 | EXISTING |
| Visibility pause | Component spec 1055, 1107 | EXISTING |
| Zero-size framing | Component spec 1138, 1159 | EXISTING |
| Context loss | Component spec 2461 | EXISTING |
| Ordinary dispose | Component spec 2513 | EXISTING |

### 4.3 NEW characterisation tests

#### 4.3.1 Slider and accessibility

**U-05.10: `aria-valuetext` content.** File: `app.slider-characterisation.spec.ts`. Setup: `createAppFixture()`, default inputs. Action: read both sliders at 0/0; set `#frontSashOpen` to 65 through the DOM and dispatch `input`; `detectChanges()`. Expectations: at 0/0, `#frontSashOpen` `aria-valuetext` is `"0% of track (max 100%)"` and `#backSashOpen` is `"0% of track (max 100%)"`. At 65/0, front is `"65% of track (max 100%)"` and rear is `"0% of track (max 35%)"`. Existing comparison: App spec 249 does not read `aria-valuetext`. Cleanup: `fixture.destroy()`; restore spies. Limitation: the screen-reader announcement is DEVICE.

**U-05.11: `aria-valuemin` and `inputmode` scope.** File: `app.slider-characterisation.spec.ts`. Action: read attributes after `detectChanges()`. Expectations: both sliders have `aria-valuemin === "0"` (correct behaviour, not a defect); `#frontSashOpen` and `#backSashOpen` have **no** `inputmode` attribute; `#width` and `#height` have `inputmode === "numeric"`. Each assertion names its element.

**U-11: visible strings and wiring.** File: `app.dom-strings.spec.ts`. Setup: default inputs (1200×1000, Anthracite, Double Glazing). Expectations, read after `detectChanges()` and `whenStable()`, with whitespace normalised:
- `figcaption.preview__caption`: `Two-panel slider · 1200 × 1000 mm · Anthracite · Double Glazing`.
- Preview `[role="img"]` `aria-label`: `Preview of a two-panel sliding window, 1200 by 1000 millimetres, Anthracite frame, Double Glazing.`
- `#width-hint`: `Typical range: 300–4000 mm.`; `#height-hint`: `Typical range: 300–3000 mm.`
- `#sashes-hint` at 0/0: `Drag sashes in 3D or use sliders (max: front 100%, rear 100%; combined up to 100%).`
- After front 65 / rear 0 (set through the DOM): `#sashes-hint` reads `… (max: front 100%, rear 35%; combined up to 100%).`
- `.field__value` after front 65: front `65%`, rear `0%`.
- `aria-describedby`: `#width` → `width-hint`; `#height` → `height-hint`; `#frontSashOpen` and `#backSashOpen` → `sashes-hint`. Each referenced id must exist in the DOM.

**U-12: labels, roles and live regions.** File: `app.dom-strings.spec.ts`.
- Canvas `role="img"` and `aria-label="3D preview of the window frame"`, read from the App fixture's canvas.
- Fallback: override `WEBGL_RENDERER_FACTORY` to throw in this one case only; assert `.preview-fallback` has `role="status"` and non-empty text. The happy path has no fallback element.
- `.quote__amount`: `aria-live="polite"` and `aria-atomic="true"`.
- Label association: six controls (`#width`, `#height`, `#frameColor`, `#glassType`, `#frontSashOpen`, `#backSashOpen`) each have a `<label for>` whose `for` matches the control's `id`. Assert six of six.

#### 4.3.2 Configuration surface

**OPT-01: dropdown configuration surface.** File: `app.dom-strings.spec.ts`. Setup: `createAppFixture()`, defaults. Expectations:
- `#frameColor` option values, in order: `Anthracite`, `White`, `Jet Black`, `Aluminium Grey`, `Golden Oak`. Visible labels equal the values. `selectedIndex === 0`; `select.value === "Anthracite"`.
- `#glassType` option values, in order: `Double Glazing`, `Triple Glazing`, `Laminated Safety Glass`, `Tinted Solar Glass`. `selectedIndex === 0`; `select.value === "Double Glazing"`.
- Change path: set `#frameColor` to `White` and dispatch `change`; assert `.window[data-frame] === "White"` and the figcaption contains `White`. Repeat for `#glassType` with `Triple Glazing`.
- Existing comparison: App spec 104 changes colour and glass through the model, not the `<select>` DOM event. The `change` bindings (`app.html` 85, 101) are not covered elsewhere.

#### 4.3.3 Dimension entry

**DIM-01: dimension entry and commit contract.** File: `app.dom-strings.spec.ts`. Five `it.each` rows, driven through `App` and checked in the DOM where noted:
1. `" 1200 "` committed on blur: `width === 1200`; `widthInput === "1200"`.
2. `"Infinity"` committed: `width === 1200` (fallback).
3. `"-Infinity"` committed: `width === 1200` (fallback).
4. `"1200.5"` committed: `width === 1200.5` (not rounded); `.quote__number` text `"18007.50"` (evaluation of `1200.5 × 1000 × 0.015`, AUTH-SANDBOX).
5. In-progress `"150"` typed with `input` (no blur): `width === 300` immediately, and the preview clamps; `widthInput === "150"` (raw text kept); after blur, `widthInput === "300"`.

Existing comparison: App spec 153 covers empty, non-numeric (including `NaN`), zero, negative, below-minimum and above-maximum. Rows 1–5 are not in that table. Known limitation: `<input step="10">` is a browser hint; no test asserts step behaviour (J2).

#### 4.3.4 Price

**PRC-01: price independence across configuration options.** File: `app.pricing.spec.ts`. 20 `it.each` rows: five frame colours × four glass types. Setup: width 1200, height 1000. Action: select the frame and glass through the DOM `change` path. Expectation: `.quote__number` text is `"18000.00"` in every row. Existing comparison: App spec 104 and 249 check price after dimension or sash changes only. Labelled: no. The test records the placeholder value as a baseline fact (Q2); it does not endorse it.

**P-03: fractional and rounding characterisation.** File: `app.pricing.spec.ts`. Five `it.each` rows, rendered through the App (`.quote__number`):

| Row | Width × height | Rendered text | Exact cents | Half-up cents | Label |
|---|---|---|---|---|---|
| a | 1201 × 999 | `17996.99` | 1799698.5 | 1799699 (`17996.99`) | none (matches half-up) |
| b | 301 × 301 | `1359.01` | 135901.5 | 135902 (`1359.02`) | **DEFECT-LABELLED** (rounds down) |
| c | 333 × 333 | `1663.34` | 166333.5 | 166334 (`1663.34`) | none (matches half-up) |
| d | 999 × 1001 | `14999.98` | 1499998.5 | 1499999 (`14999.99`) | **DEFECT-LABELLED** (rounds down) |
| e | 4000 × 1000 | `60000.00` | 6000000 | 6000000 (`60000.00`) | none (new pair, exact) |

- Exact cents are `1.5 × w × h` (AUTH-STATIC derivation from `w × h × 0.015` dollars). Rendered values are the App output (AUTH-SANDBOX for the expected text).
- Rows b and d carry DEFECT-LABELLED. Their comments state the half-up value and point to FP-01.
- Existing comparison: 1200×1000 is covered by App spec 85 (`18000.00`). App spec 153 is a dimension-validation table, not a price check. No existing test asserts the fractional or rounding rows above.

#### 4.3.5 Sash behaviour

**S-06: simultaneous component input (A-08).** File: `window-preview-3d.sash-sync.spec.ts`. Setup: component fixture, no drag. Action: in one change-detection cycle, `setInput('frontSashOpen', 1)` and `setInput('backSashOpen', 1)`; then `detectChanges()`. Expectation: the applied front position corresponds to 1.0; `backSashOpen()` is `0` after write-back. The result follows the **both-changed `else` branch** of `syncSashOpenState` (lines 2013–2016): `nextFront = candidateFront`, `nextBack = min(candidateBack, max(0, 1 − nextFront))`. Existing comparison: no existing test sets both models in one cycle. Labelled: **no DEFECT label**. Reachability (§5.2): the App UI cannot produce this input.

**S-03: opening-combination clearance sweep.** File: `window-preview-3d.clearance.spec.ts`. Eight rows: widths {300, 4000} × sash states {(0,0), (1,0), (0,1), (0.6, 0.4)} (front, rear). Action: set width and both sashes through component inputs; `detectChanges()`; flush frames. Expectations, as relations rather than numbers: sash group Box3 bounds stay within the track bounds; handle and lock boxes do not intersect the meeting stile or the opposite sash; the front and rear group positions equal `closedSashOffsetX ∓ fraction × maxSashTravelM`. Existing comparison: component spec 2007–2019 covers the closed state at three widths; the opening axis is not covered. Labelled: no. Limitation: uses the existing hardware geometry as built.

**PTR-10: plane versus screen projection mode.** File: `window-preview-3d.drag.spec.ts`. Two rows: a front-facing camera (plane mode) and a near-edge-on camera (screen mode). Action: start a drag through the real raycaster. Expectation: the active session's `mode` matches the row. Necessity: the public observable (finite, opening result) is already covered by C34; `mode` needs a narrow read (§4.6).

**PTR-11: plane intersection null below threshold.** File: `window-preview-3d.drag.spec.ts`. Action: call `intersectDragPlane` through a narrow cast, with a ray satisfying `|ray·normal| < 0.1`. Expectation: returns `null`. Existing comparison: none.

**SASH-01: pointer-path boundary clamp.** File: `window-preview-3d.drag.spec.ts`. Setup: rear at 1.0 through the model; controls enabled. Action: real-raycaster drag of the front sash by 80 px. Expectation: front stays 0; rear stays 1; `controls.enabled === true` after pointer up. Existing comparison: C31 covers the model path only.

#### 4.3.6 Pointer

All four are in `window-preview-3d.pointer.spec.ts`.

- **PTR-04: middle button rejected.** `button: 1` on the canvas. Expectation: no session starts (`activeSashDrag === null`); `setPointerCapture` not called. Existing comparison: C34 covers `button: 2` only.
- **PTR-05: right-click pass-through.** `button: 2` with no active drag. Expectation: `defaultPrevented === false`; `stopPropagation` not called. The guard returns before `preventDefault`. Existing comparison: C34 asserts rejection, not pass-through.
- **PTR-08: foreign `lostpointercapture` ignored.** While an owner drag is active, dispatch `lostpointercapture` for a different pointer id. Expectation: session remains active; controls remain disabled. Existing comparison: C34 covers owner release only.
- **PTR-12: `pointercancel` release count.** Owner drag; dispatch `pointercancel` for the owner. Expectations: `releasePointerCapture` called exactly once with the owner id; `controls.enabled === true`. Existing comparison: C33 dispatches `pointercancel` at 2270 and asserts control restoration only (D-4, C-3 confirmed).

#### 4.3.7 Lifecycle and session

**U-13: console-clean interactions.** File: `window-preview-3d.lifecycle.spec.ts`. Scope: spies on `console.error` and `console.warn` are installed before the body and asserted empty at its end. The body runs, in order: mount; width and height change; frame and glass change; front and rear sash input; a real-raycaster drag start, move and up; a resize; destroy. The fallback path (C01) and any test that intentionally throws are excluded. Limitation: this is a jsdom observation, not proof of browser or GPU console silence.

**L-10: camera after background orbit.** File: `window-preview-3d.lifecycle.spec.ts`. Action: apply a rotate through the `OrbitControls` API (not a pointer drag); `update()`; flush. Expectations: camera position changes; `frontSashOpen` and `backSashOpen` unchanged. Existing comparison: C09 and C11 cover damping and the loop, not an orbit with openings present.

**SES-01: dimension change while custom-zoomed (corrected, C09).** File: `window-preview-3d.lifecycle.spec.ts`.
- Setup: component at width 1200, height 1000. Call `resetCameraFraming()` and flush; record `d_fit1200` as the camera distance to the target.
- Zoom: call `controls.dollyIn(0.6)` (non-clamping: the scale is inside [0.35, 3.5]), then `controls.update()`, then `raf.flushAll()` to settle damping and set `hasCustomZoom`. Record `d_zoom` and the azimuth and elevation of the camera relative to the target.
- Expectation before change: `d_zoom / d_fit1200` equals 0.6 within floating-point tolerance.
- Action: `setInput('width', 2400)`; `detectChanges()`; `whenStable()`; `raf.flushAll()` to flush pending work after the dimension change.
- Record `d_post` (camera distance) and the post-change azimuth and elevation, **before** any further camera change.
- Measure the new unzoomed fit distance by calling `resetCameraFraming()` and recording `d_fit2400`. This is the only camera change after the measurement.
- Expectations: `d_post / d_fit2400` equals the pre-change zoom ratio within tolerance; azimuth and elevation are unchanged; the rebuild count is exactly one (call-count spy on `rebuildWindowGeometry`, §4.6).
- Avoid reading `baselineFitDistance`. The fit distance comes from the public `resetCameraFraming()` method.
- Existing comparison: C13 and C14 cover custom zoom on ordinary resize, not on a geometry rebuild.

**SES-02: dimension change during an active drag.** File: `window-preview-3d.lifecycle.spec.ts`. Action: start a real-raycaster drag on the front sash; change width while the pointer is held; flush. Expectations: `activeSashDrag === null`; `releasePointerCapture` called for that pointer id; `controls.enabled === true`; no sash position jump on the next pointer move. Existing comparison: none.

**SES-03: device pixel ratio (corrected, C05).** File: `window-preview-3d.lifecycle.spec.ts`. Three `it.each` rows. Each row saves the original `window.devicePixelRatio` descriptor (or its absence) before the test and restores it in cleanup. The `ResizeObserver` callback is triggered through `MockResizeObserver.trigger()`, so `handleResize(false)` runs; `handleResize(true)` is not used.
- **Row 1 (init at DPR 3).** Set `devicePixelRatio` to 3 **before** the fixture is created. Expectation: `setPixelRatio(2)` called during init.
- **Row 2 (transition across the clamp).** Initialise at DPR 1. Clear spies. Change `devicePixelRatio` to 3 at constant viewport dimensions. Trigger the non-forced `ResizeObserver` path. Expectation: `setPixelRatio(2)` called exactly once. The transition is 1 → 3 because 3 → 2 is not observable: both clamp to 2.
- **Row 3 (unchanged).** Initialise, flush, clear spies. Keep DPR and dimensions unchanged. Trigger the non-forced `ResizeObserver` path. Expectation: `setPixelRatio` not called, and no render requested by the resize path after flushing pending frames.
- Existing comparison: the fake renderer records `setPixelRatio`; the existing spec sets it only in the mock (line 80), so no existing test varies DPR.
- Source: `handleResize` 1905–1945, guard 1915–1934; ResizeObserver call site 846; init calls 728 and 848 (final preflight §4.3).

**SES-04: context restore failure.** File: `window-preview-3d.lifecycle.spec.ts`. Action: dispatch `webglcontextlost`; make the environment factory throw on the restore call; dispatch `webglcontextrestored`. Expectations: `unavailable()` is `true` (protected signal, read through a narrow cast); `.preview-fallback` is visible; no duplicate listeners; the renderer is disposed once. Existing comparison: C35 covers successful restore only. Limitation: synthetic events on a canvas without a real context (J8).

**SES-05: teardown during drag and idempotent dispose (corrected, C10).** File: `window-preview-3d.lifecycle.spec.ts`.
- Setup: real-raycaster drag started on the front sash. Capture `const controlsRef = state.controls!` **before** `fixture.destroy()`.
- Action: `fixture.destroy()`.
- Expectations after destroy: `releasePointerCapture` called for the owner pointer; `controlsRef.enabled === true`; the private `scene` is `null`.
- Second invocation: call the existing private `dispose()` through a narrow cast: `(component as unknown as { dispose(): void }).dispose()`. Expectations: it does not throw; the geometry `dispose` spy count is unchanged by the second call.
- Production method visibility is not changed.
- Existing comparison: C36 covers ordinary destroy.

**OPT-02: material transitions while a sash is open (corrected, C04).** File: `window-preview-3d.option-sash.spec.ts`. Two declarations.
- **Frame declaration:** `it.each` over four rows: White, Jet Black, Aluminium Grey, Golden Oak. Starting from the default Anthracite.
- **Glass declaration:** `it.each` over three rows: Triple Glazing, Laminated Safety Glass, Tinted Solar Glass. Starting from the default Double Glazing.
- Setup, per row: component at defaults; set `frontSashOpen` to 0.6 through the model; flush frames; record `sashFrontGroup.position.x` (narrow read, §4.6). Then clear `renderSpy`, geometry and material disposal spies, and any rebuild spy.
- Action: set the preset through the component input; flush frames.
- Expectations: exactly one render (`renderSpy` called once); zero geometry disposals; zero rebuilds; `sashFrontGroup.position.x` unchanged.
- The unchanged default-preset rows (Anthracite and Double Glazing) are **removed** (C04). Assigning an unchanged signal input never re-runs the effect, so those rows could not exercise the material-update implementation. The no-op guard is covered by the existing test at component spec 1298–1308.
- Seven cases in total across the two declarations.

**SASH-02: non-finite sash inputs and no-op reset.** File: `window-preview-3d.sash-sync.spec.ts`. Action: set `frontSashOpen = NaN` and `backSashOpen = Infinity` through the model; `detectChanges()`. Expectations: both model values read back as `0` (per `clampUnit`); `front + back ≤ 1`; sash positions finite (scene-graph read). Then, at 0/0, call `resetSashPositions()` through a narrow cast and expect no render to be scheduled (`renderSpy` not called after flush). Existing comparison: none for non-finite values. `resetSashPositions` appears in the existing spec only at 986, 1049 and 1989.

**DIM-02: sash state survives dimension edits (App level).** File: `app.slider-characterisation.spec.ts`. Setup: front 45 and rear 25 through the DOM. Action: change width 1200 → 2400 through the DOM and blur. Expectations: `aria-valuenow` values remain 45 and 25; front `max` is 75 and rear `max` is 55; `.field__value` texts are unchanged; `.quote__number` is `"36000.00"`; reset returns both to 0. Existing comparison: C32 covers openings at component level only; App spec 249 does not change width.

**INT-01: App-to-3D pointer round trip (included, C08).** File: `app.slider-characterisation.spec.ts`. One declaration, one case.
- Fixture: `createAppFixture()`, default 1200×1000 framing. Canvas `getBoundingClientRect` returns a 600×320 box. `.preview-container` `clientWidth`/`clientHeight` report 600×320.
- Mocks: `MockIntersectionObserver`; `mockAnimationFrames()`; pointer-capture stubs on the canvas. The real `THREE.Raycaster` is used; no raycaster stub.
- Action: `pointerdown` at `(clientX 400, clientY 160)` on the canvas (PF-PROBE: this point hits `sashFront` at default framing); `pointermove` in the direction that opens the front sash (the implementer confirms the direction at implementation and records it); `pointerup`; `detectChanges()`.
- Expectations: `#frontSashOpen` `value` is no longer `"0"`; `#frontSashOpen` `aria-valuenow` equals `value`; `value` equals the App's `frontSashPercent` getter; the rear slider is unchanged.
- No new private-state reads. All assertions use DOM attributes, the App's public getter and the component's public inputs.
- Stop rule: if implementation reveals an unexpected blocker, stop and report it. Do not silently drop INT-01.

### 4.4 Pricing reference (separate suite, §5)

**FP-01: exhaustive reference grid.** File: `testing/pricing-fingerprint.spec.ts`. One declaration, one case. Asserts the four values in §5.4. It tests the reference arithmetic in `testing/pricing-grid.helper.ts`. It is **not** a test of the production App.

**FP-02: reference oracle self-check.** File: `testing/pricing-fingerprint.spec.ts`. One declaration with two `it.each` rows: `(1200, 1000)` → `1800000` cents; `(301, 301)` → `135902` cents (half-up). Tests the oracle, not the App.

### 4.5 Assertion-level DOM expectations

These values are read at 1200 × 1000, Anthracite, Double Glazing, sashes 0/0, after `detectChanges()` and `whenStable()`.

| Element | Selector | Expected |
|---|---|---|
| Caption | `figcaption.preview__caption` | `Two-panel slider · 1200 × 1000 mm · Anthracite · Double Glazing` |
| 2D preview | `[role="img"]` in the preview | `aria-label` = `Preview of a two-panel sliding window, 1200 by 1000 millimetres, Anthracite frame, Double Glazing.` |
| Width hint | `#width-hint` | `Typical range: 300–4000 mm.` |
| Height hint | `#height-hint` | `Typical range: 300–3000 mm.` |
| Sashes hint | `#sashes-hint` | `Drag sashes in 3D or use sliders (max: front 100%, rear 100%; combined up to 100%).` |
| Front readout | `.field__value` in the field containing `#frontSashOpen` | `0%` |
| Rear readout | `.field__value` in the field containing `#backSashOpen` | `0%` |
| Price | `.quote__number` | `18000.00` |
| Canvas | component canvas | `role="img"`, `aria-label="3D preview of the window frame"` |
| Quote | `.quote__amount` | `aria-live="polite"`, `aria-atomic="true"` |

The hint text is taken from `app.html` 152–155. Whitespace is normalised, so the template's line break does not affect the expected string.

### 4.6 Private-access register (C10, extended)

Revision 5's register listed five items. Authoring Revision 6 showed that it was incomplete, because several tests need the component's private state. The full register is below. Each entry is a **narrow** access. None changes production method visibility.

| # | Access | Form | Used by | Justification |
|---|---|---|---|---|
| P-1 | Session `mode` | read `activeSashDrag.mode` | PTR-10 | Only way to observe plane versus screen mode. |
| P-2 | `intersectDragPlane` | call through a cast | PTR-11 | Direct check of the threshold; no public observable. |
| P-3 | Drag session presence | read `activeSashDrag` (null or not) | PTR-04, PTR-08, SES-02, SES-05 | Session start and end are not otherwise observable. |
| P-4 | `resetSashPositions` | call through a cast (protected) | SASH-02 | Q6: the method is unwired and called directly. |
| P-5 | `scene` after destroy | read `scene` | SES-05 | Only observable for the teardown assertion. |
| P-6 | `dispose` second invocation | call through a cast | SES-05 | C10: explicitly permitted for idempotence. |
| P-7 | `controls` | read the field; call `dollyIn`, `update` | SES-01, L-10, SES-05, PTR-12 | `OrbitControls` is the only public surface for zoom and damping. |
| P-8 | `rebuildWindowGeometry` call count | call-count spy through a cast | SES-01 | "Exactly one rebuild" needs a call count; disposal counts alone do not separate rebuilds from reuse. |
| P-9 | `unavailable` signal | read through a cast (protected) | SES-04 | Only observable state for the fallback. |
| P-10 | `sashFrontGroup`, `sashBackGroup`, `windowGroup` | scene-graph read (`position.x`, traversal) | OPT-02, SASH-02, S-03 | Scene-graph observables, preferred over private cache reads. |
| P-11 | `closedSashOffsetX`, `maxSashTravelM` | read | S-03 | Needed to express expected positions. |
| P-12 | `camera` | read the field | L-10, SES-01 | Only observable for camera position and azimuth. |

Explicitly **not** permitted: any private cache field (`widthGeometryCache` and the rest), `baselineFitDistance`, `hasCustomZoom` and `appliedFrontOpen`. Each would need a new entry before use.

Narrow private reads already present in the existing suite (for example `maxSashTravelM` at 2019) are not new.

### 4.7 Count reconciliation (independent recalculation)

**Starting point:** Revision 5 proposed 76 cases, 31 declarations, 30 IDs.

| Step | Cases | Declarations | IDs | Note |
|---|---|---|---|---|
| Revision 5 proposal | 76 | 31 | 30 | Includes S-07 and OPT-02's two unchanged rows |
| Withdraw S-07 (C03) | −1 → 75 | −1 → 30 | −1 → 29 | Coverage now EXISTING (App spec 283, 302–305) |
| Remove OPT-02 unchanged rows (C04) | −2 → 73 | 0 → 30 | 0 → 29 | Frame: 5 → 4 rows; glass: 4 → 3 rows; declarations unchanged |
| Include INT-01 (C08) | +1 → 74 | +1 → 31 | +1 → 30 | Conditional gate now passed by preflight |

**Revised new cases: 74.** Declarations and cases are counted separately throughout.

**Per-file allocation (after all corrections):**

| File | Location | IDs | Declarations | Cases |
|---|---|---|---|---|
| `app.dom-strings.spec.ts` | ordinary | OPT-01, U-11, U-12, DIM-01 | 4 | 8 |
| `app.pricing.spec.ts` | ordinary | PRC-01, P-03 | 2 | 25 |
| `app.slider-characterisation.spec.ts` | ordinary | U-05.10, U-05.11, DIM-02, INT-01 | 4 | 4 |
| `window-preview-3d.pointer.spec.ts` | ordinary | PTR-04, PTR-05, PTR-08, PTR-12 | 4 | 4 |
| `window-preview-3d.drag.spec.ts` | ordinary | PTR-10, PTR-11, SASH-01 | 3 | 4 |
| `window-preview-3d.sash-sync.spec.ts` | ordinary | S-06, SASH-02 | 2 | 2 |
| `window-preview-3d.clearance.spec.ts` | ordinary | S-03 | 1 | 8 |
| `window-preview-3d.option-sash.spec.ts` | ordinary | OPT-02 (frame, glass) | 2 | 7 |
| `window-preview-3d.lifecycle.spec.ts` | ordinary | U-13, L-10, SES-01, SES-02, SES-03, SES-04, SES-05 | 7 | 9 |
| **Ordinary subtotal** | | **28 IDs** | **29** | **71** |
| `testing/pricing-fingerprint.spec.ts` | separate | FP-01, FP-02 | 2 | 3 |
| **Total new** | | **30 IDs** (28 ordinary + 2 fingerprint) | **31** | **74** |

Row-by-row check of the ordinary subtotal: 8 + 25 + 4 + 4 + 4 + 2 + 8 + 7 + 9 = 71. Declarations: 4 + 2 + 4 + 4 + 3 + 2 + 1 + 2 + 7 = 29.

**Totals after M0 (expected):**

| Suite | Declarations | Cases |
|---|---|---|
| Existing (`app.spec.ts`, component spec) | 42 | 75 |
| Ordinary new | 29 | 71 |
| **Ordinary suite total** (`npm test -- --watch=false`) | **71** | **146** |
| Fingerprint suite (separate command) | 2 | 3 |
| **Combined** | **73** | **149** |

These are expected counts, not executed results. The executed counts are recorded in §8, Phase 5.

**ID list (authoritative).** Ordinary IDs (28): OPT-01, U-11, U-12, DIM-01, PRC-01, P-03, U-05.10, U-05.11, DIM-02, INT-01, PTR-04, PTR-05, PTR-08, PTR-12, PTR-10, PTR-11, SASH-01, S-06, SASH-02, S-03, OPT-02, U-13, L-10, SES-01, SES-02, SES-03, SES-04, SES-05. Fingerprint IDs (2): FP-01, FP-02. Total: 30.

---

## 5. Fingerprint procedure (separate mandatory suite)

### 5.1 Two separate things

**A. Production App pricing (PRC-01, P-03).** Runs the real App and reads rendered `.quote__number` text. It does not extract, refactor or copy the formula.

**B. Reference arithmetic (FP-01, FP-02).** A pure function in `testing/pricing-grid.helper.ts` computes an exact half-up reference over the domain and a FNV-1a fingerprint of the result. It replicates the production expression inline. **It is not an execution of the App, and it must not be described as one.**

**Limitation:** if the production formula changed, FP-01 would not detect it. Only PRC-01 and P-03 would detect a change, and only on the rows they test.

### 5.2 Placement and commands (C02)

| Suite | File | Command | Discovered by ordinary suite? |
|---|---|---|---|
| Ordinary | `src/app/characterisation/*.spec.ts` (9 files) and existing specs | `npm test -- --watch=false` | Yes |
| Fingerprint (separate, mandatory) | `testing/pricing-fingerprint.spec.ts` | `npx --no-install ng test --watch=false --include ../testing/pricing-fingerprint.spec.ts` | **No** (outside `src/`) |
| Standalone arithmetic check | `testing/pricing-grid.helper.ts` | `node --input-type=module -e 'const m = await import("./testing/pricing-grid.helper.ts"); console.log(JSON.stringify(m.computePricingGrid()));'` (run from the repository root in Git Bash, as verified) | Not applicable |

Verification status of these commands:
- `--include ../testing/…` exit 0 (PF-PROBE, technical preflight §2 and final preflight §5.1 form with `--include`).
- The standalone command exit 0 with the expected JSON, verified by the final preflight (§2.3).
- The ordinary suite does not discover `testing/` (PF-PROBE, `--list-tests`, technical preflight Task 1 and final preflight §5.2).

### 5.3 Exact algorithm

**Domain.** Width: integers 300 through 4000 inclusive (3,701 values). Height: integers 300 through 3000 inclusive (2,701 values). Total: 3,701 × 2,701 = **9,996,401** pairs.

**Iteration order.** Outer loop: `w` ascending from 300 to 4000. Inner loop: `h` ascending from 300 to 3000. Each pair is visited once.

**Production value (replicated expression).** `prod = (w * h * 0.015).toFixed(2)`. This is the App's `this._width() * this._height() * 0.015` followed by `toFixed(2)`, as rendered at `app.html` 226. Multiplication is left to right.

**Production cents.** `prodCents` is `prod` with the decimal point removed. `"1359.01"` gives `"135901"`. Every `toFixed(2)` output has two decimals.

**Reference cents (exact half-up).** The exact price is `1.5 × w × h` cents. Half-up rounding to an integer number of cents is:

```
refCents = Math.floor((3 * w * h + 1) / 2)
```

All intermediate values are below 2^53 (the largest is 36,000,000). No floating point is used for the reference.

**Mismatch.** A pair is a mismatch when `String(refCents) !== prodCents`. The direction is **down** when `Number(prodCents) < refCents`, and **up** otherwise.

### 5.4 Serialization, hash and expected results

**Record.** For each pair, in the order of §5.3, the ASCII record is:

```
w + "," + h + "," + refCents + "," + prodCents + "\n"
```

Example: `"301,301,135902,135901\n"`. Decimal digits with no leading zeros. ASCII, so one byte per character.

**Hash.** FNV-1a 32-bit, streamed as one sequence across all records:

```
h = 0x811c9dc5                       // offset basis, set once before the first record
for each record, for each character c (code 0–127):
    h = h XOR c
    h = Math.imul(h, 0x01000193) >>> 0   // prime; the result is an unsigned 32-bit value
output: h as 8 lowercase hex digits, zero-padded
```

There is no per-record reset. The hash is verified against published FNV-1a vectors before use (`""` → `811c9dc5`, `"a"` → `e40c292c`, `"foobar"` → `bf9cf968`), as the final preflight did.

**Expected results.** The values below were reproduced independently by Freebuff (EXT-EXEC, final preflight §2.2, three runs, implementation written from the prose alone and validated against the FNV-1a vectors). The author's sandbox port gave the same values (AUTH-SANDBOX).

| Quantity | Expected | Basis |
|---|---|---|
| Total pairs | **9,996,401** | EXT-EXEC (Freebuff, 3 runs) |
| Mismatches | **1,690,798** | EXT-EXEC (Freebuff, 3 runs) |
| Downward mismatches | **1,690,798** | EXT-EXEC |
| Upward mismatches | **0** | EXT-EXEC |
| Mismatch percentage | **16.914%** | EXT-EXEC |
| Fingerprint (lowercase hex) | **`c257d4f8`** | EXT-EXEC (Freebuff, 3 runs), AUTH-SANDBOX |

Sample mismatches: `301x301 prod=1359.01 ref=135902`; `301x303 prod=1368.04 ref=136805`; `301x309 prod=1395.13 ref=139514`; `301x311 prod=1404.16 ref=140417`.

Spot values, reproduced by Freebuff (9 of 9): `1200×1000 → 18000.00`; `300×300 → 1350.00`; `4000×3000 → 180000.00`; `4000×1000 → 60000.00`; `1201×999 → 17996.99`; `301×301 → 1359.01`; `333×333 → 1663.34`; `999×1001 → 14999.98`.

**Retired candidate.** `606b9839` is retired. No algorithm or serialization for it exists in the material available, and it cannot be reproduced.

### 5.5 Pass and fail criteria (C01, C02)

**FP-01 passes only when all four hold:**
1. Total pairs equal `9996401`.
2. Mismatches equal `1690798`; downward equal `1690798`; upward equal `0`.
3. The fingerprint equals `c257d4f8`.
4. It completes within the 60-second test-local timeout.

**FP-02 passes only when** the two reference rows equal `1800000` and `135902` cents exactly.

**A timeout is a verification failure** (C01). A slow run that completes within 60 seconds is **not** a failure. The runtime is recorded, not gated (C02).

**Standalone command passes only when** exit code is 0 and the parsed JSON equals `{"total":9996401,"mismatches":1690798,"down":1690798,"up":0,"fingerprint":"c257d4f8"}`. The stderr warning `MODULE_TYPELESS_PACKAGE_JSON` is acceptable and must not be suppressed. `package.json` is not modified to suppress it (C06).

### 5.6 Test-local timeout syntax (C01)

FP-01 and FP-02 each use the three-argument Vitest form with a test-local option, and no global configuration:

```ts
import { describe, it, expect } from 'vitest';
import { computePricingGrid } from './pricing-grid.helper';

describe('pricing reference fingerprint', () => {
  it('FP-01 exhaustive reference grid', { timeout: 60000 }, () => {
    const r = computePricingGrid();
    expect(r.total).toBe(9996401);
    expect(r.mismatches).toBe(1690798);
    expect(r.down).toBe(1690798);
    expect(r.up).toBe(0);
    expect(r.fingerprint).toBe('c257d4f8');
  });
});
```

The `{ timeout: 60000 }` form was verified by the final preflight (76 passed with the probe at timeout 60000).

### 5.7 Helper requirements

- No imports, no `node:` modules, no `process`, no `import.meta`, no `@types/node`.
- Only erasable TypeScript: type annotations only; no `enum`, `namespace` or parameter properties.
- Exports `computePricingGrid(): { total: number; mismatches: number; down: number; up: number; fingerprint: string }`.
- Contains the marker comment `M0-HELPER-MARKER-PRICING-GRID` (used by the dist gate, §7.4).

---

## 6. Helper files and the existing harness

### 6.1 Helper files (root-level `testing/`)

| File | Purpose | Imports |
|---|---|---|
| `testing/three-preview.helper.ts` | Fake renderer, fake environment, `MockResizeObserver` (with `trigger()`), `MockIntersectionObserver` (with `trigger()`), `mockAnimationFrames()` (`flushNext`, `flushAll`, `callsFor`), scene traversal helpers. Marker `M0-HELPER-MARKER-THREE-PREVIEW`. | `vi` from `'vitest'` (explicit) |
| `testing/browser-mocks.helper.ts` | `clientWidth`/`clientHeight` stubs; pointer-capture stubs; `devicePixelRatio` override with saved descriptor and restore; console spies for U-13. Marker `M0-HELPER-MARKER-BROWSER-MOCKS`. | `vi` from `'vitest'` (explicit) |
| `testing/pricing-grid.helper.ts` | Pure reference grid and FNV-1a fingerprint (§5). No imports. Marker `M0-HELPER-MARKER-PRICING-GRID`. | None |

All three helpers are **new code** that mirrors the patterns of the existing specs. No code is extracted from, moved out of, or edited in an existing spec.

### 6.2 Discovery and compilation facts

| Fact | Basis |
|---|---|
| `tsconfig.app.json` includes `src/**/*.ts` and excludes `src/**/*.spec.ts`. Helpers under `testing/` are not in the application program. | PF-PROBE (technical preflight Task 1: `tsc -p tsconfig.app.json --listFiles` lists only the five app files). Gate §7.4 G1 re-runs it on the final tree. |
| A `testing/` file imported by a spec is type-checked and compiled. | PF-PROBE (technical preflight Task 1: `tsc -p tsconfig.spec.json` compiled the imported helper with no errors). |
| `@angular/build:unit-test` does not discover `*.helper.ts` under `testing/`. | PF-PROBE (`--list-tests`, technical preflight Task 1). |
| `testing/` spec files are not discovered by `npm test -- --watch=false`. | PF-PROBE (final preflight §5.1 and §5.2). |
| A spec under `testing/` runs with `--include ../testing/…`. | PF-PROBE (technical preflight Task 2, exit 0). |
| Production dist does not contain helper markers. | PF-PROBE (technical preflight Task 1: `dist-marker-hits: 0`). Re-run on the final tree (G2). |

**Open point (new, see §7.4 G4):** `testing/pricing-fingerprint.spec.ts` is **not** in `tsconfig.spec.json`'s `include`, and nothing imports it. Neither preflight type-checked it. Its compilation must be verified by a CLI-only check (no configuration change).

---

## 7. Permitted files, forbidden paths and implementation-time gates

### 7.1 Permitted new files (allow-list)

Ordinary characterisation specs (9):
- `src/app/characterisation/app.dom-strings.spec.ts`
- `src/app/characterisation/app.pricing.spec.ts`
- `src/app/characterisation/app.slider-characterisation.spec.ts`
- `src/app/characterisation/window-preview-3d.pointer.spec.ts`
- `src/app/characterisation/window-preview-3d.drag.spec.ts`
- `src/app/characterisation/window-preview-3d.sash-sync.spec.ts`
- `src/app/characterisation/window-preview-3d.clearance.spec.ts`
- `src/app/characterisation/window-preview-3d.option-sash.spec.ts`
- `src/app/characterisation/window-preview-3d.lifecycle.spec.ts`

Separate fingerprint spec (1):
- `testing/pricing-fingerprint.spec.ts`

Helpers (3):
- `testing/three-preview.helper.ts`
- `testing/browser-mocks.helper.ts`
- `testing/pricing-grid.helper.ts`

Evidence (new files only, under `docs/evidence/`, named `p2-m0-*`):
- `docs/evidence/p2-m0-baseline-*.log`, `p2-m0-run-*.log`, `p2-m0-fingerprint-*.log`, `p2-m0-build-*.log`, `p2-m0-gates-*.log`

Baseline record (committed only under gate 19):
- `docs/p2-m0-baseline.md`

**Total new spec and helper files: 13** (9 ordinary specs, 1 separate spec, 3 helpers).

### 7.2 Forbidden paths

- Every existing file under `src/`, including `src/app/app.ts`, `src/app/app.html`, `src/app/app.css`, `src/app/app.spec.ts`, `src/app/window-preview-3d/window-preview-3d.component.ts`, `.html`, `.css` and `.spec.ts`.
- `package.json`, `package-lock.json`, `angular.json`, `tsconfig*.json`, any Vitest or build configuration, `.gitignore`.
- `public/`.
- Existing `docs/` files, including `docs/p17-independent-code-review.md`, `docs/p17.1-qa-report.md`, `docs/p17.1-regression-test-plan.md`, `docs/p2-m0-technical-readiness.md` and `docs/p2-m1-technical-design-proposal.md`.
- The stash.
- Previous QA evidence.

**Do not inspect, execute, modify or incorporate unrelated untracked files in the main worktree** (C-5 of the attachment). Antigravity reads only the files named in this specification and the baseline source.

### 7.3 Stop rules

Stop and report (do not edit configuration to proceed) when:
- A helper gate (G1–G3) fails.
- The standalone command or the fingerprint suite gives any value other than §5.4.
- An existing test fails on the untouched baseline.
- A new warning appears in the build that is not one of the two baseline warnings.
- INT-01 hits an unexpected blocker (C08).
- A TypeScript compilation check (G4) fails for a reason other than the new test code.
- Any change to a forbidden path is required.

### 7.4 Implementation-time gates

These are the gates the implementer must run. Items marked **verified** were verified by a preflight reviewer in its own worktree; the implementer must still run them on the final tree.

| Gate | Check | Command | Pass condition | Status before implementation |
|---|---|---|---|---|
| G1 | Helpers excluded from the application program | `npx tsc -p tsconfig.app.json --noEmit --listFiles` | No `testing/` path listed | **Verified** by PF-PROBE (technical preflight); re-run |
| G2 | Helpers and fingerprint absent from production output | `npm run build`, then search `dist/` for each marker | Exit 0; zero matches | **Verified** by PF-PROBE; re-run |
| G3 | Helper import works in the runner | Temporary spec importing `testing/three-preview.helper.ts`, run with `--include`, then deleted | Exit 0 | **Verified** by PF-PROBE (technical preflight Task 1); re-run |
| G4 | **TypeScript compilation of `testing/pricing-fingerprint.spec.ts`** | CLI check without configuration change, for example `npx tsc --noEmit --strict --target ES2022 --module ES2022 --moduleResolution bundler --skipLibCheck --noPropertyAccessFromIndexSignature --noImplicitOverride --isolatedModules testing/pricing-fingerprint.spec.ts testing/pricing-grid.helper.ts` | Exit 0 | **Not verified.** New risk R-1 (§10) |
| G5 | Same check for the ordinary specs | `npx tsc -p tsconfig.spec.json --noEmit` | Exit 0 | Verified in the probe for an imported file; re-run with the nine specs |
| G6 | Ordinary suite does not discover the fingerprint spec | `npx --no-install ng test --list-tests` | No `pricing-fingerprint` in the list | **Verified** by PF-PROBE; re-run |
| G7 | Standalone arithmetic check | §5.2 command | Exit 0; JSON equal to §5.5 | **Verified** by final preflight; re-run |
| G8 | Fingerprint suite passes | §5.2 separate command | Exit 0; FP-01 and FP-02 pass within 60 s | **Verified** by PF-PROBE with the timeout (76 passed at timeout 60000); re-run on the final spec |
| G9 | Ordinary suite count | `npm test -- --watch=false` | 146 passed | Expected; **TBR** |

If G4 fails and the cause is a type error in the new spec, fix the spec. If it fails for reasons outside the new code (for example, TypeScript 6 rejecting a CLI flag), stop and report.

---

## 8. Implementation instructions for Antigravity

Work only in `C:\Users\sovan\Downloads\Code\windowcraft-ai1` on the observed branch `feature/p17-code-review`, at `475951b`. Do not commit or push.

### Phase 0 — Pre-implementation record

1. Confirm the branch, `HEAD = 475951beb55ea1842b17a15744cc69577d7bbc7d`, Node v22.23.5 and npm 10.9.9.
2. Run `git status --porcelain -uall` and `git stash list`. Save both outputs to `docs/evidence/p2-m0-baseline-pre-status.log`.
3. Confirm `docs/` is untracked and that the inventory matches the pre-existing list. Do not open unrelated files in it.

### Phase 1 — Dependencies and baseline

4. If `node_modules` is absent, run `npm ci`. Run `git diff --quiet -- package.json package-lock.json`; it must exit 0.
5. Run `npm test -- --watch=false` three times. Expect 75 passed. Save the three logs as `docs/evidence/p2-m0-baseline-run-1.log`, `…-run-2.log` and `…-run-3.log`. Record wall-clock (with `time`) and the Vitest `Duration`.
6. Run `npm run build`. Save the log as `docs/evidence/p2-m0-build-baseline.log`. Record the `main`, `styles` and `app.css` sizes and the two warnings.

### Phase 2 — Helpers and helper gates

7. Create the three helpers in `testing/` with their marker comments, and no tests. Create nothing under `src/` yet.
8. Run G1, G2 and G6 (`--list-tests`). Save the logs as `docs/evidence/p2-m0-gates-*.log`.
9. Create a temporary spec under `src/app/characterisation/` that imports `../../../testing/three-preview.helper`, run it with `npx --no-install ng test --watch=false --include src/app/characterisation/<temp>.spec.ts`, and delete it. This is G3.
10. Run G4 and record the result. If G4 fails for a reason outside the new code, **stop and report**.

### Phase 3 — Fingerprint suite and standalone check

11. Write `testing/pricing-grid.helper.ts` exactly as §5.3–5.4 specify.
12. Run the standalone command (§5.2) from the repository root in Git Bash. Expect exit 0 and the JSON in §5.5. Accept the `MODULE_TYPELESS_PACKAGE_JSON` warning on stderr. Save the log as `docs/evidence/p2-m0-fingerprint-standalone.log`. **If any value differs, stop.**
13. Write `testing/pricing-fingerprint.spec.ts` as §5.6 specifies (FP-01 and FP-02, with explicit `vitest` imports).
14. Run the separate command (§5.2). Expect FP-01 and FP-02 to pass. Run it three times, recording each `Duration` and wall-clock. Save as `docs/evidence/p2-m0-fingerprint-run-1.log` to `-run-3.log`.

### Phase 4 — Characterisation specs (order matters)

15. Write each ordinary spec in this order, running each alone with `--include` after it is written and recording the result in `docs/evidence/p2-m0-run-<file>.log`:
    1. `app.pricing.spec.ts` (PRC-01, P-03)
    2. `app.dom-strings.spec.ts` (OPT-01, U-11, U-12, DIM-01)
    3. `app.slider-characterisation.spec.ts` (U-05.10, U-05.11, DIM-02, INT-01)
    4. `window-preview-3d.sash-sync.spec.ts` (S-06, SASH-02)
    5. `window-preview-3d.drag.spec.ts` (PTR-10, PTR-11, SASH-01)
    6. `window-preview-3d.pointer.spec.ts` (PTR-04, PTR-05, PTR-08, PTR-12)
    7. `window-preview-3d.clearance.spec.ts` (S-03)
    8. `window-preview-3d.option-sash.spec.ts` (OPT-02, seven cases)
    9. `window-preview-3d.lifecycle.spec.ts` (U-13, L-10, SES-01…SES-05)
16. Each test follows §4 exactly: its setup, action and expectations. Use the helpers in §6 and mocks as §4.1 lists.
17. Use only the private accesses in §4.6. Any further private access requires stopping and reporting.
18. Do not modify, split, move or re-order any existing test. In particular, do not split the bundled C34 test (F-5).
19. A failing NEW test is reported with its output. Do not change production code to make it pass (Q1). Correct the **test** only if the test is wrong against the stated expectation, and record the correction.
20. For INT-01 (C08), record the drag direction chosen and the observed `value`. If INT-01 is blocked, stop and report.

### Phase 5 — Full verification

21. Run `npm test -- --watch=false` three consecutive times. Expect **146 passed** each time. Record counts and runtimes.
22. Run the separate fingerprint command (already done in Phase 3; repeat once more as the final run). Expect FP-01 and FP-02 to pass.
23. Run `npm run build`. Expect exit 0, the same two warnings and no new warning. Compare sizes with Phase 1 and record the comparison.
24. Run G2 (dist markers) on the final build.
25. Run the git gates in §9.1 (gates 12–16).

### Phase 6 — Baseline record (not committed)

26. Write `docs/p2-m0-baseline.md` from measured results only. Every field not measured is marked TBR. Include the timings, counts, sizes, warnings, the G1–G9 results and the private-access list actually used.

### Phase 7 — Hand-over (no commit)

27. Hand the worktree to Freebuff with §9.2. Do not commit. Commit and push are Q5, which require explicit user authorisation.

---

## 9. Acceptance criteria

### 9.1 Mandatory gates

| # | Gate | Command or check | Pass condition |
|---|---|---|---|
| 1 | Branch, baseline, runtime, locked dependencies | `git rev-parse --abbrev-ref HEAD`; `git rev-parse HEAD`; `node -v`; `npm -v`; lockfile diff | Branch `feature/p17-code-review`; HEAD `475951b…`; v22.23.5; npm 10.9.9; zero manifest or lockfile changes |
| 2 | Pre-implementation Git status | `git status --porcelain -uall`; `git stash list` | Recorded; stash unchanged |
| 3 | All 75 original tests unchanged | `git diff --name-only 475951b -- src/app/app.spec.ts src/app/window-preview-3d/window-preview-3d.component.spec.ts` | No output |
| 4 | Ordinary suite runs | `npm test -- --watch=false` | Exit 0 |
| 5 | Ordinary suite passes three consecutive times | Three runs of gate 4 | All exit 0 |
| 6 | Executed counts and runtimes recorded | Vitest summary; `time` | 146 passed in each run; runtimes recorded (no pass or fail on runtime) |
| 7 | Fingerprint suite passes | §5.2 separate command | Exit 0; FP-01 and FP-02 pass within 60 s |
| 8 | Standalone arithmetic check | §5.2 standalone command | Exit 0; JSON equal to §5.5 |
| 9 | Production build exits 0 | `npm run build` | Exit 0 |
| 10 | Bundle sizes compared | Build log | Recorded against `875.72 kB`, `7.05 kB`, `196.56 kB` |
| 11 | Budget warnings | Build log | Only the two baseline warnings; any other is investigated and recorded |
| 12 | Whitespace | `git diff --check` | Exit 0 |
| 13 | Tracked changes | `git diff --name-only 475951b` | Empty |
| 14 | All changes including untracked | `git status --porcelain -uall` | Only the allow-list (§7.1) and pre-existing `docs/` |
| 15 | Allow-list comparison | Manual or scripted comparison of gate 14 with §7.1 | Exact match |
| 16 | No production, existing test, dependency or configuration change | Gates 13 and 14 | Pass |
| 17 | Baseline record complete | `docs/p2-m0-baseline.md` | Every TBR filled from an actual run |
| 18 | Freebuff independent verification | §9.2 | Written review; blocking findings resolved |
| 19 | User authorisation before commit | Explicit instruction | Recorded before any commit |
| 20 | Helpers and fingerprint excluded from production output and application compilation | G1 and G2 | Pass |
| 21 | Ordinary suite does not discover the fingerprint spec | G6 | Pass |
| 22 | Fingerprint spec compiles | G4 | Pass |

### 9.2 Freebuff independent acceptance

Freebuff receives the worktree at the implementation state, this specification, the baseline record and the evidence logs. It does not receive the implementer's conclusions.

Freebuff must:
1. Reproduce gates 1–16 and 20–22 independently.
2. Reproduce the fingerprint values in §5.4 and FP-01 and FP-02 with the TypeScript helper, and the standalone JSON in §5.5.
3. Confirm that each ID in §4 appears in exactly one file, and that the declaration and case counts match §4.7.
4. Confirm that DEFECT-LABELLED rows are only P-03 rows b and d, and that S-06 has no DEFECT label.
5. Confirm that S-07 is absent and that its behaviour maps to App spec 283 and 302–305 (§4.2).
6. Confirm that OPT-02 has seven cases and no default-preset row.
7. Confirm that SES-03 has the three cases in §4.3.7 and restores `devicePixelRatio`.
8. Confirm that SES-05 captures the controls reference before destruction and that the second `dispose()` is the only added private call there.
9. Confirm that the private accesses used match §4.6, and that no unregistered private access exists.
10. Confirm that no executed result is stated without a log.
11. Report each finding as blocking or non-blocking.

### 9.3 Expected final counts (acceptance targets)

| Measure | Target |
|---|---|
| Ordinary suite, executed cases | 146 (75 existing + 71 new) |
| Ordinary suite, declarations | 71 (42 existing + 29 new) |
| Fingerprint suite, executed cases | 3 |
| Fingerprint suite, declarations | 2 |
| Combined new cases | 74 |
| Combined executed cases | 149 |
| Combined declarations | 73 |
| Test IDs (new) | 30 (28 ordinary, 2 fingerprint) |
| New spec and helper files | 13 |

---

## 10. Remaining implementation-time risks

| ID | Risk | Mitigation |
|---|---|---|
| R-1 | **TypeScript compilation of `testing/pricing-fingerprint.spec.ts`** is not verified. `tsconfig.spec.json` does not include `testing/`, and nothing imports the spec. | Gate G4: a CLI-only check with no configuration change. If it fails for reasons outside the new code, stop and report. |
| R-2 | **Discovery of the separate suite is by path.** The fingerprint spec is found by `--include ../testing/…`. A future change to the builder's include could change this. | Gate G6 and gate 21 re-check discovery on every run. |
| R-3 | **Timing variance.** Measured fingerprint times range from 1.6 s to 13 s depending on host and runner. | Timings are recorded, not gated (C02). The 60 s timeout is the only time limit. |
| R-4 | **SES-01 relies on a private method call-count spy** (P-8) and on `controls`/`camera` reads (P-7, P-12). | Each is registered in §4.6. Freebuff checks the register (§9.2 item 9). |
| R-5 | **INT-01 drag direction** is chosen at implementation. | Recorded per Phase 4 step 20. The assertion is direction-independent. |
| R-6 | **OPT-02's exactly-one-render** depends on flushing the sash setup before clearing spies. | Explicit setup order in §4.3.7. |
| R-7 | **SES-03 row 2 render expectation.** This specification asserts `setPixelRatio(2)` exactly once; whether the resize path also requests a render is not asserted, because the source at 1905–1945 has not been re-read for it. | Implementer re-reads `handleResize` and asserts only what it does. |
| R-8 | **Build headroom.** `app.css` is 7.05 kB against a 4 kB warning and an 8 kB error budget (about 0.95 kB before the hard error). The initial bundle is 875.72 kB against 500 kB and 1 MB. | M0 adds no production CSS. Any later milestone must budget against these numbers. |
| R-9 | **Two worktrees, two branch names.** The implementation worktree and the QA worktree report different branches (`feature/p17-code-review` and `feature/p17-qa-review`). | Gate 1 records the branch of the worktree in use. |
| R-10 | **Unverified author inference.** `git diff` does not show untracked files. | Gate 14 is authoritative. |
| R-11 | **The private-access register was incomplete in Revision 5.** Fixed in §4.6. | Freebuff checks it (§9.2 item 9). |

---

## 11. Known issues and deferred decisions

### 11.1 Known issues (characterised, not fixed)

| ID | Issue | Treatment | Deferred to |
|---|---|---|---|
| KD-1 | Price is the placeholder `width × height × 0.015`, shown without a currency code. | PRC-01 and P-03 characterise it. Placeholder policy (Q2). | M3 |
| KD-2 | `toFixed(2)` rounds 1,690,798 of 9,996,401 integer pairs (16.914%) down relative to exact half-up. None rounds up incorrectly. | P-03 rows b and d (DEFECT-LABELLED). FP-01 records the count. | M3 (Q2) |
| KD-3 | `resetSashPositions` and `resetCameraFraming` are not wired to any template event. | Preserved (Q6). Called directly only in the approved tests (SASH-02, SES-01). | M2 or M4 |
| KD-4 | Simultaneous component input (S-06) and sequential App input (A-09, covered by App spec 249) can differ for sum-violating inputs. Not reachable from the App UI. | S-06 is NEW and unlabelled. A-09 is EXISTING. Not a confirmed defect (§12.2). | M2 (normalisation policy) |
| KD-5 | Slider ARIA coverage gap in the **test suite**, not the source. `aria-valuetext` is present but unasserted. | Closed by U-05.10 and U-05.11. | Closed in M0 |
| KD-6 | Reset button enablement depends only on App sash percentages (`app.html` 158–166). | No new test. App spec 249 covers the disabled and enabled states. The property is structural (§11.2). | Not scheduled |
| F-2 | Drag-direction sign flip near dead-on. | Documented; not weakened by tests. | Later milestone |
| F-5 | Bundled C34 test cannot be split in M0. | Deferred; needs separate authorisation. | Separate authorisation |
| F-6 | Upstream `OrbitControls` `TypeError` with concurrent non-touch pointers. | Documented; not weakened by tests. | Upstream or later milestone |

### 11.2 Explicitly deferred decisions

- **KD-6 closed without a test.** The disabled expression reads only App sash percentages, so the 3D component has no path into it. App spec 249 covers the states that matter.
- **Structural budget for 3D totals** (49 meshes, 34 instanced, 119 instances, 6,424 triangles, 32 geometries, 6 materials). A later geometry change updates these constants in one reviewed change, and never by removing assertions.
- **Private access.** Limited to §4.6. Any new access needs a register entry first.
- **Placeholder policy** (KD-1, KD-2). Deferred to M3. M0 does not change the formula or rounding.

---

## 12. Correction traceability

### 12.1 Owner corrections C01–C10 (attachment)

| ID | Correction | Where applied | Status |
|---|---|---|---|
| C01 | FP-01 and FP-02 have test-local 60 s timeouts; global configuration unchanged; a timeout is a failure | §5.5, §5.6, §4.4 | Applied |
| C02 | Fingerprint moved to `testing/pricing-fingerprint.spec.ts`; Option A; ordinary and separate commands; ordinary suite excludes it; runtime gate removed; timings recorded; discovery, compilation, cross-root import and bundle exclusion verified without configuration change | §3 (Q3), §5.2, §6.2, §7.4, §9.1 | Applied; compilation (G4) is an open gate (R-1) |
| C03 | S-07 withdrawn; behaviour mapped to App spec 283 and 302–305; matrices, counts and references updated | §2.4, §4.2, §4.7, §5.2, §11.1 | Applied |
| C04 | OPT-02 unchanged default-preset rows removed; seven cases retained; assertions preserved; no claim about unchanged signal inputs | §4.3.7 | Applied |
| C05 | SES-03: three cases (init at DPR 3; 1 → 3 non-forced transition; unchanged non-forced); DPR restored in cleanup | §4.3.7 | Applied |
| C06 | Freebuff's standalone results recorded; pass criteria exit 0 and parsed JSON; warning acceptable; no `package.json` change; reference arithmetic separated from production App tests | §5.4, §5.5, §4.4, §11.1 (KD-2) | Applied |
| C07 | "Front-priority branch" replaced by the both-changed `else` branch; S-02, PTR-12 and S-07 findings recorded | §2.3, §2.4, §4.3.5 | Applied |
| C08 | INT-01 included; real raycaster; 600×320 canvas; observer, animation-frame, bounding-rectangle and pointer-capture mocks; asserts slider value and `aria-valuenow`; no new private reads; stop rule | §4.3.7, §4.7, §9.3 | Applied |
| C09 | SES-01: non-clamping zoom 0.6; flush before and after; fit distance from `resetCameraFraming()`; no `baselineFitDistance`; assertions preserved | §4.3.7 | Applied |
| C10 | SES-05: controls captured before destroy; pointer capture released; controls re-enabled; narrow second `dispose()` permitted; register updated; visibility unchanged | §4.3.7, §4.6 | Applied |

### 12.2 Confirmed and reconciled findings (C07 and the preflights)

| Finding | Source | Outcome |
|---|---|---|
| Fingerprint `c257d4f8`, 1,690,798, down-only, 16.914% reproduced | Final preflight §2 (Freebuff, 3 runs) | **Blocker B-1 closed** |
| Standalone command exit 0 with expected JSON | Final preflight §2.3 | **Blocker B-5 closed**; warning accepted (C06) |
| In-suite fingerprint exceeds Vitest's default 5 s timeout | Final preflight §2.4 | Blocker B-8: fixed by C01 |
| 10 s runtime target unattainable (baseline median 9.80 s) | Final preflight §5.3 | Gate removed (C02) |
| `--include` and `--exclude` both work; `src/`-prefixed path accepted | Final preflight §5.1; technical preflight Task 2 | Used as specified |
| Default suite does not discover `testing/` specs | Technical preflight Task 2 (`--list-tests`) | Basis of C02 |
| Fallback in Rev5 §6.7 has a discovery gap for `src/` placement | Technical preflight Task 2 | Resolved by moving the spec to `testing/` (C02) |
| Helper placement verified: exclusion from app compile and dist, import resolution, no discovery of helpers | Technical preflight Task 1 | Adopted (§6.2); gates re-run (G1–G3) |
| HI-4 review claim wrong: S-02 is EXISTING | Final preflight §3 | §2.4, §4.2 |
| PTR-12 genuinely NEW | Final preflight §3 | §4.3.6 |
| S-07 gate fails: duplicate of App spec 283 and 305 | Final preflight §3 | Withdrawn (C03) |
| DIM-02 values derived and confirmed | Final preflight §3 | Hard-coded (§4.3.7) |
| SASH-02 confirmed; `clampUnit` returns 0 | Final preflight §3 | §4.3.7 |
| S-06 terminology wrong ("front-priority branch") | Final preflight §3 | Corrected (C07) |
| OPT-02 default-preset rows vacuous (no effect re-run on unchanged input) | Final preflight §4.2; technical preflight §3.2 | Removed (C04) |
| SES-03 row 2 must transition across the clamp, through the non-forced path | Final preflight §4.3; technical preflight §3.3 | Corrected (C05) |
| SES-01 needs a non-clamping scale, flushing, and a public fit-distance measurement | Technical preflight §3.4 | Corrected (C09) |
| SES-05 needs the controls reference before destroy, and a narrow second `dispose()` | Technical preflight §3.5 | Corrected (C10) |
| INT-01 feasible; no new private reads | Technical preflight §3.1 | Included (C08) |
| Private-access register incomplete | Author self-review while drafting Rev6 | Expanded (§4.6, R-11) |

### 12.3 Measured or reported discrepancies

| Item | Discrepancy | Resolution |
|---|---|---|
| Standalone fingerprint time | 1.63 s (review), 4.78–5.11 s (final preflight), 2.74 s (author sandbox) | Host variance; timings recorded, not gated (§2.5) |
| Freebuff's HI-4 | The review said no travel table; the preflight shows the travel values are asserted | Preflight adopted (§2.4) |
| Branch name | Technical preflight: `feature/p17-code-review` (ai1); final preflight: `feature/p17-qa-review` (ai2) | Each worktree's branch is recorded (R-9) |
| Technical preflight Task 1 compile check | Checked the probe, which was imported; the fingerprint spec is not imported | New gate G4 (R-1) |
| Ordinary declarations | Rev5 §4.3.8 totals and Rev5 §7.1 subtotals match | Confirmed by the author and the final preflight §4.1 |

### 12.4 Original 24-finding register (Rev5 §13.1, updated)

| ID | Resolution in Rev5 | Rev6 change |
|---|---|---|
| CR-1 | Content assertion for `aria-valuetext` | None |
| CR-2 | Standalone command and fallback | Fallback is now the separate mandatory suite (C02) |
| HI-1 | Helpers in root `testing/` | Gates G1–G3; fingerprint spec also in `testing/` |
| HI-2 | DEFECT label removed from S-06 | None |
| HI-3 | Anchors corrected | None |
| HI-4 | S-02 EXISTING | Confirmed (§2.4) |
| HI-5 | OPT-01 | None |
| HI-6 | Seven duplicates removed | S-07 added to the withdrawn list (C03) |
| HI-7 | Allow-list gate | None |
| ME-1 | `inputmode` scoped | None |
| ME-2 | KD-5 rewritten | None |
| ME-3 | U-11, U-12, U-13 defined | None |
| ME-4 | D-04–D-07 and A-01–A-07 not carried forward | None |
| ME-5 | PRC-01 and P-03 | None |
| ME-6 | P-04 removed | None |
| ME-7 | Build and repeat gates | Timings recorded, not gated (C02) |
| ME-8 | S-03 distinguished | None |
| ME-9 | KD-6 explicitly deferred | None |
| LO-1 | Canonical location | Rev6 at `scratchpad/src/docs/p2-m0-implementation-spec-rev6.md` |
| LO-2 | KD-5 anchor widened | None |
| LO-3 | U-05.6 anchor widened | None |
| LO-4 | Slider `.value` property | None |
| LO-5 | PTR-12 retained (confirmed) | §4.3.6 |
| LO-6 | G-02a merged | None |

### 12.5 Blocking corrections (review §8.1) and R1–R14

All eleven blocking corrections and R1–R14 remain resolved as in Rev5 §13.2 and §13.4, with these updates:

| Item | Rev6 update |
|---|---|
| R6 (sash state across dimension edits) | DIM-02 (unchanged) |
| R7 (option change with sash open) | OPT-02, now seven cases (C04) |
| R8 (zoom across rebuild) | SES-01, corrected (C09) |
| R9 (drag across rebuild) | SES-02 (unchanged) |
| R12 (device pixel ratio) | SES-03, corrected (C05) |
| R14 (teardown edges) | SES-05, corrected (C10) |
| R3 (accessibility) and R2 (readout) | Unchanged |

The audit's split of bundled C34 remains deferred (F-5).

---

## 13. Totals summary

| Measure | Value |
|---|---|
| Existing declarations | 42 |
| Existing executed cases | 75 |
| New test IDs | 30 (28 ordinary, 2 fingerprint) |
| New declarations | 31 (29 ordinary, 2 fingerprint) |
| New executed cases | 74 (71 ordinary, 3 fingerprint) |
| Ordinary suite after M0 | 71 declarations; **146 cases** |
| Fingerprint suite after M0 | 2 declarations; **3 cases** (separate command) |
| Combined after M0 | 73 declarations; **149 cases** |
| New spec and helper files | 13 (9 ordinary specs, 1 separate spec, 3 helpers) |

These are expected counts. They are **not** executed M0 results.

---

## 14. Readiness

**Ready to hand over to Antigravity:** yes, with the implementation-time gates in §7.4 and the stop rules in §7.3.

Hand-over conditions:
1. Q1–Q6 are approved (§3, recorded here).
2. Freebuff has reproduced the fingerprint values (§5.4, EXT-EXEC; B-1 closed).
3. The standalone command is verified (§5.2; B-5 closed).
4. The helper placement is verified by preflight and must be re-run by the implementer (G1–G3).
5. The separate fingerprint command is verified by preflight and must be re-run (G8).

Not yet verified:
- R-1 (TypeScript compilation of the separate spec, G4).
- The implementation of INT-01 (R-5).
- The SES-01 call-count spy (R-4).
- The SES-03 render expectation (R-7).

**Local facts that still require local verification.** This author has no access to the Windows worktrees. The following must be confirmed on the implementation worktree: branch and HEAD; the absence of tracked changes; the helper gates G1–G3; G4; G8; the counts in §9.3; and the build sizes and warnings.

**No M0 implementation has been performed. No command has been run in any worktree by this author. No commit or push has been made.**
