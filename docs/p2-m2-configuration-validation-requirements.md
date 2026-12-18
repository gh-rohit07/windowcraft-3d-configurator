# WindowCraft P2 M2 — Configuration Store and Validation: Independent Requirements Analysis

- **Milestone:** P2 M2, Configuration Store and Validation
- **Baseline:** `475951beb55ea1842b17a15744cc69577d7bbc7d`, branch `feature/p17-qa-review`, worktree `C:\Users\sovan\Downloads\Code\windowcraft-ai2`
- **Status:** requirements analysis only. No store, no code and no test was written. Nothing here is implemented or approved.
- **Evidence classes:** **STATIC** (read at `475951b`), **DOC** (a claim from another document), **PLANNED M0** (declared in `p2-m0-implementation-spec-rev6.md`, not executed, not verified).
- **No claim is made that M0 or M1 has passed.**

## 1. Purpose and method

This document separates three things that are easy to mix:

1. **Existing behaviour** at `475951b`, with anchors.
2. **Proposed M2 responsibilities**, as requirements with acceptance criteria.
3. **Decisions that only the project owner can make**, numbered D-01 onwards.

It does not design a store. Section 6 states requirements and acceptance criteria; it deliberately does not choose a class layout.

## 2. Existing behaviour

### 2.1 State ownership

There is no store and no service. State lives in two components:

| Owner | State | Anchor |
|---|---|---|
| `App` | 8 writable signals: `_width`, `_height`, `_widthInput`, `_heightInput`, `_frameColor`, `_glassType`, `_frontSashOpen`, `_backSashOpen` | `app.ts:19-26` |
| `App` | 5 derived getters (percent, max percent, price) | `app.ts:88-106` |
| `WindowPreview3dComponent` | 2 input signals (`width`, `height`), 2 string inputs (`frameColor`, `glassType`), 2 models (`frontSashOpen`, `backSashOpen`) | `component:439-443` |
| `WindowPreview3dComponent` | shadow cache: `appliedFrontOpen`, `appliedBackOpen` | `component:495-496` |
| `WindowPreview3dComponent` | framing and viewport cache: `hasCustomZoom` `:472`, `baselineFitDistance` `:484`, `lastViewportWidth` `:481`, `lastDevicePixelRatio` `:483` |
| `WindowPreview3dComponent` | render fallback flag `unavailable` | `component:451` |

The `App` signals are **private**, and every public field is a getter/setter pair. That matters: a direct assignment from a test passes through clamping, but the 3D write-back path (`component:2021-2030`) sets the model signals without calling those setters.

### 2.2 Angular signal dependencies

The dependency graph is small and explicit:

| Signal reader | Signals read | Effect |
|---|---|---|
| Dimension effect, constructed at `component:738` | `width()`, `height()` | rebuild geometry when the clamped metres change, then reframe `:741-759` |
| Frame effect, `component:761` | `frameColor()` | `applyFrameColor`; render only if it returns `true` `:761-772` |
| Glass effect, `component:774` | `glassType()` | `applyGlassType`; render only if `true` `:774-785` |
| Sash effect, `component:787` | `frontSashOpen()`, `backSashOpen()` | `syncSashOpenState(..., false)`; render only if changed `:787-798` |
| Template, `app.html` | all 8 writable signals plus derived getters | re-render the panel, preview attributes, caption and quote |

Two mechanisms keep this from looping:

1. `syncSashOpenState` writes the model signals inside `untracked()` (`component:2021-2030`), so the write-back does not re-enter the effect.
2. `applyFrameColor` and `applyGlassType` compare the resolved preset **by reference** with the applied one and return `false` when unchanged (`component:963-965`, `:990-992`). The preset objects come from module-level `Map`s, so the reference is stable.

Any M2 store that produces a new object per change, or that resolves a preset through a function that builds a fresh object, breaks mechanism 2 and causes a render on every change detection cycle. This is a real, cheap-to-trigger regression.

### 2.3 Raw input versus committed configuration

| Signal | Role | Written by | Read by |
|---|---|---|---|
| `_widthInput` | draft text for `#width` | `onWidthInput` `app.ts:126`, `commitWidthInput` `:137`, `width` setter `:34` | `[value]` binding `app.html:51` |
| `_width` | committed number | `onWidthInput` `:127`, `commitWidthInput` `:136`, `width` setter `:33` | template, 3D, price |
| `_heightInput` | draft text for `#height` | `onHeightInput` `:142`, `commitHeightInput` `:153`, `height` setter `:43` | `[value]` binding `app.html:71` |
| `_height` | committed number | `onHeightInput` `:143`, `commitHeightInput` `:152`, `height` setter `:42` | template, 3D, price |

There is no `frameColor` or `glassType` draft. The `<select>` writes the value directly (`app.html:85`, `:101`).

Key behaviour: typing updates **both** the draft and the committed value on every keystroke (`app.ts:125-128`). The draft is not a staging area; it is a separate copy of the text. Blur only rewrites the draft to the committed value (`app.ts:130-139`).

### 2.4 Input parsing and clamping

```
onWidthInput(raw)                      app.ts:125
  _widthInput = raw
  _width = validateDimension(raw, 300, 4000, 1200)

validateDimension(raw, min, max, fallback)   app.ts:159
  trimmed = raw.trim()
  if trimmed === '' -> fallback
  clampFinite(Number(trimmed), min, max, fallback)

clampFinite(v, min, max, fallback)     app.ts:173
  if !Number.isFinite(v) -> fallback
  Math.min(max, Math.max(min, v))
```

Three properties follow, and each is a decision that M2 must either preserve or change:

1. **An empty box resets to the default, it does not keep the previous value.** It also does not clamp to the minimum. So clearing the width box while typing immediately moves the preview and the price to 1200 mm.
2. **A non-finite value is the default, not the last good value.** `abc` -> `NaN` -> 1200.
3. **There is no error state.** No field is ever marked invalid, no message is shown, and the committed value is always usable. The hint text (`app.html:56`, `:76`) is static.

The component repeats the clamp (`clampMm` `component:1898-1903`, used at `:741-755` and `:1024-1026`) with the same values, so a value that reaches the component out of range is silently corrected a second time.

### 2.5 Frame and glass selection

`App.frameColor` (`app.ts:60-65`) and `App.glassType` (`app.ts:67-72`) accept any string. The `<select>` restricts what a user can produce, but nothing validates the value.

The component resolves the string at render time: `FRAME_PRESETS.get(frameColor) ?? FRAME_PRESETS.get(DEFAULT_FRAME_COLOR)!` (`component:959`) and the glass equivalent (`:986`). An unknown value therefore:

- shows the default **material** in 3D,
- prints the **raw string** in the caption (`app.html:203-204`), the preview `aria-label` (`:181-190`) and the quote detail (`:223`),
- sets `data-frame` / `data-glass` to the raw string (`:175-176`), which matches no CSS rule, so the base colour at `app.css:271-273` applies.

Three surfaces, three different results, from one value.

### 2.6 Coupled sash constraints

Three separate mechanisms act on the same pair:

| Layer | Rule | Anchor |
|---|---|---|
| `App` model clamp | `value = min(max(0, 1 - other), max(0, value)); NaN -> 0` | `app.ts:181-188` |
| `App` display quantisation | `front = round(f*100)`; `back = min(100 - front, round(b*100))`; maxima are `100 - other` | `app.ts:88-102` |
| Component clamp and write-back | `candidate = clampUnit(); next = min(candidate, max(0, 1 - other))` with a `1e-6` epsilon; writes both models inside `untracked` | `component:1966-2036` |

The write-back means a slider value can change without the `App` setter running. The display quantisation means the model and the displayed percentage can differ (front 0.505, rear 0.495 -> display 51 % and 49 %; see H-2 of the M1 review).

### 2.7 Reset semantics

`resetSashes()` (`app.ts:120-123`) sets both sash signals to `0` directly. It does not go through `clampSashOpen`, which is safe because 0 is always valid. The button is disabled when both percentages are 0 (`app.html:162`).

What reset does **not** do:

- It does not reset dimensions to 1200 x 1000.
- It does not reset frame colour or glass type.
- It does not clear the draft strings.
- It does not reset the camera.
- The component has `resetSashPositions()` (`component:1957-1965`) and `resetCameraFraming()` (`:1945-1948`), and **neither is wired to any UI control** (rev6 Q6 keeps them unwired).

So "reset" today means "close both sashes". There is no configuration reset, no undo and no cancel.

### 2.8 Invalid configuration handling

There is no invalid configuration state. Every field is either clamped or accepted as-is. Consequences:

- The price can never fail to compute, because width and height are always finite numbers.
- The 3D preview can never fail to build, because dimensions are clamped a second time.
- The only user-visible failure mode is the WebGL fallback (`component:451`, template `role="status"`), which is unrelated to configuration.
- An invalid frame or glass value does not fail; it produces the three-way inconsistency in §2.5.

### 2.9 State synchronisation between App and 3D

```
App signal -> template binding -> component input/model -> effect -> applied cache -> scene
                    ^                                              |
                    +----------- untracked write-back -------------+   (sashes only)
```

- Dimensions, frame and glass are **one-way** (`app.html:211-214`).
- Sashes are **two-way** (`[(frontSashOpen)]`, `[(backSashOpen)]`, `app.html:215-216`).
- The write-back exists because a 3D drag produces a value the `App` did not send.

The `App` setter clamp and the component clamp can therefore disagree about which value wins. In practice the component wins for drag, and the `App` wins for slider input, because the slider goes through `onFrontSashInput` (`app.ts:108-112`) before the model is written.

### 2.10 Pricing recalculation dependencies

`estimatedPrice` (`app.ts:105`) reads `_width` and `_height` only. It is a plain getter, not a `computed()`, so it is recalculated every time the template reads it, which is every change detection cycle where the quote node is checked. There is no memoisation, no caching and no update event.

The quote is a live region (`app.html:225`: `aria-live="polite"`, `aria-atomic="true"`). Sash changes re-render the quote element but keep the text, so the live region announces the same value again. Whether that is desirable is a decision (D-09).

### 2.11 Rendering update dependencies

| Change | Rebuilds geometry? | Updates material? | Camera change? | Render |
|---|---|---|---|---|
| width or height | yes, if clamped metres change (`component:750-755`) | no | reframe if framing exists (`:756-758`) | coalesced `requestRender()` |
| frame colour | no | yes, in place (`:954-979`) | no | only if the preset changed |
| glass type | no | yes, in place (`:981-1000`) | no | only if the preset changed |
| sash opening | no | no | no | transform only (`:2038-2048`) |
| resize | no | no | yes (`handleResize` `:1905-1945`) | `requestRender()` or direct `render()` |

## 3. B1 — Validation decision matrix

"Planned M0" states what rev6 declares. It is not a result. "M2 responsibility" is a proposal, not a decision.

| # | Scenario | Existing behaviour | Source evidence | Planned M0 coverage | Potential M2 responsibility | Decision needed |
|---|---|---|---|---|---|---|
| 1 | **Empty dimension input** | Committed value becomes the **default** (1200 / 1000), not the previous value and not the minimum. The draft stays `''` until blur, so the box is empty while the preview shows 1200 | `app.ts:126-127`, `:161-166`; blur `:130-139` | `DIM-01` row 1 (`blur` only); `app.spec.ts:153` row 1 (input path) | Choose between "empty = default", "empty = keep previous", "empty = invalid with a message". If default is kept, the store must expose the same fallback | **D-01** |
| 2 | **Non-numeric input** | `Number('abc')` -> `NaN` -> default. The box keeps `abc` until blur, then shows `1200` | `app.ts:167-169`, `:173-176` | `app.spec.ts:153` row 2 (`abc`, `NaN`); `DIM-01` | Decide whether an error is surfaced. Today the user sees their text replaced silently on blur | **D-02** |
| 3 | **Non-finite values** (`Infinity`, `-Infinity`) | `Number.isFinite` fails -> default. Not covered by any existing test | `app.ts:174-176`; `component:1899-1901` | `DIM-01` rows 2-3 | Confirm the rule at the domain boundary. **Caution:** `DIM-01` sets `input.value = "Infinity"` on `<input type="number">`. Browsers and jsdom sanitise an invalid number input to `''`, so the handler may receive an empty string and the assertion would pass through the blank rule rather than the non-finite rule. The M0 verifier must check this, and if it holds, rows 2-3 are vacuous and must call `onWidthInput('Infinity')` directly | **D-03** |
| 4 | **Negative values** | Clamped to the minimum: `-500` -> 300, `-250` -> 300 | `app.ts:178` | `app.spec.ts:153` row 4 | Confirm that a negative value should not be reported. It is silently normalised today | **D-04** |
| 5 | **Values outside the permitted limits** | Clamped: `5000` -> 4000, `4500` -> 3000. The draft is rewritten on blur | `app.ts:178` | `app.spec.ts:153` row 6; `DIM-01` | Decide whether an out-of-range value is a warning that the user can see, or a silent clamp | **D-05** |
| 6 | **Decimal dimensions** | Accepted and kept: `1200.5` -> `1200.5`. No rounding. Price becomes `18007.50` | `app.ts:159-179`; `app.html:226` | `DIM-01` row 4 | Decide whether decimals are allowed. `step="10"` (`app.html:50`, `:70`) suggests a whole-centimetre product. If decimals are rejected, that is a behaviour change, not a refactor | **D-06** |
| 7 | **Unknown frame / glass identifier** | Accepted into state. 3D shows the default material silently; caption, `aria-label` and quote show the raw string; the 2D preview falls back to the base colour | `app.ts:60-72`; `component:959`, `:986`; `app.html:175-176`, `:203-204`, `:223` | none | Decide the resolution policy. A resolver that returns a default changes visible text (M1 review H-5). A store must not hide the difference between "known" and "fell back" | **D-07** |
| 8 | **Invalid sash opening values** | Slider path clamps; `NaN` -> 0 (`clampSashOpen`); `-1` -> 0; `1.5` -> `1 - other` | `app.ts:181-188`; `component:1966-1972` | `SASH-02` (component level, `NaN` and `Infinity`) | Decide whether the `App` setter path needs the same guarantee. It already has it; it is only untested | **D-08** |
| 9 | **Simultaneous sash updates** | No batching. Two writes in one tick apply in order, each clamped against the other. The `App` UI cannot produce this; a drag produces one value at a time | `app.ts:74-86`; `app.spec.ts:313-317`; `component:2013-2016` | `S-06` (component, both changed in one cycle) | Decide whether simultaneous writes are a supported input. If not, the store must reject them explicitly rather than resolve them by order | **D-09** |
| 10 | **Reset operations** | `resetSashes()` sets both sashes to 0, bypassing the clamp. Button disabled at 0/0. Dimensions, materials and drafts are untouched. No full reset exists | `app.ts:120-123`; `app.html:156-162` | none (the existing spec covers the button at `app.spec.ts:339-352`) | Decide the scope of reset: sashes only, or whole configuration. Decide whether reset is announced to assistive technology. Consider whether a full reset re-triggers the live region | **D-10** |

### 3.1 Rows that need a new M0 note

Row 3 (non-finite) and row 6 (decimals) both depend on a fact about the DOM that is not yet checked. Row 6 is guarded by `DIM-01` row 4, which asserts `width === 1200.5`; if the input sanitises, that row is also affected. Both should be confirmed during M0 verification, not assumed.

### 3.2 What the matrix shows overall

- **Nothing is invalid today.** All ten scenarios end in a defined, usable value. There is no error state to preserve, and M2 would be *adding* one.
- **Three rules exist in two places each**: dimensions (App, component), the coupled sum (App, component), and the display cap (App only, but it depends on the model). A store that centralises two of the three creates a new inconsistency.
- **The draft string is the only state without a clear owner.** It belongs to presentation, but validation reads it (`validateDimension` takes the raw string). If it moves to a store, blur behaviour moves with it.

## 4. B2 — State-management risks

### R-1 — Multiple sources of truth for the same value

| Value | Copies | Anchor |
|---|---|---|
| Width, height | `App._width` / `_height` (committed), `App._widthInput` / `_heightInput` (draft), component input, component `currentWidthM` / `currentHeightM` (metres, cached) | `app.ts:19-22`; `component:746-748`; `component:1024-1026` |
| Sash front | `App._frontSashOpen`, component model, `appliedFrontOpen`, slider DOM `value`, displayed percent | `app.ts:25`; `component:495`; `component:2041` |
| Frame / glass | `App` signal (label), component input, `appliedFramePreset` reference, CSS attribute | `app.ts:23-24`; `component:961`; `app.html:175-176` |

The sash case is the dangerous one: **four** copies, one of which (`appliedFrontOpen`) is the only one that positions the mesh.

**Requirement:** REQ-05. Exactly one authoritative value per field. Cached derived values are allowed only if the rules that produce them are pure and tested.

### R-2 — The draft string has no home in a value-based store

`validateDimension` takes a `string` (`app.ts:159`). A store that holds only numbers cannot validate a blank or partially typed value. A store that holds strings moves presentation into the state layer.

**Requirement:** REQ-06. The draft string is explicitly owned, and the rule for "draft empty but committed value present" is stated and tested. Today the preview jumps to the default while the box is empty (D-01).

### R-3 — Invalid intermediate states during typing

Typing `1` into the width box runs `onWidthInput('1')` -> `Number('1') = 1` -> clamped to `300` (`app.ts:125-128`, `:178`). The 2D preview, the 3D geometry and the price all jump to 300 before the user has typed `1200`. This is existing behaviour, and it is the single most visible effect of committing on every keystroke.

**Requirement:** REQ-07. State what the user should see while a partial value is present. The options are: commit on every keystroke (today), commit on blur only, or commit a clamped preview while showing the draft. Each has a different test.

### R-4 — Signal feedback loop risk

The current loop is closed safely: the component writes the model inside `untracked()` (`component:2021-2030`), so the sash effect does not re-enter. The frame and glass effects are idempotent by preset reference identity (`component:963-965`, `:990-992`).

A store that (a) derives a configuration from the model signals with `computed()` and (b) writes the normalised value back to those signals will loop, or will fight the component's write-back on every drag frame. The existing tests would not detect it; `component spec` would show a render count greater than one.

**Requirement:** REQ-08. The data flow direction is stated, and a test asserts render count and model stability across a drag. M0 `OPT-02` (7 rows, one render per material change) and `U-13` (console-clean) are the closest existing guards.

### R-5 — Redundant rendering

Four effects can each request a render. `requestRender()` coalesces, so the cost is small. The real redundancy risk is a resolver that returns a new object per call: `applyFrameColor` would then always return `true`, and every change detection cycle would paint.

**Requirement:** REQ-09. Preset resolution returns a stable reference, and a test asserts that setting the same finish twice produces one render, not two. M0 `OPT-02` covers one assignment; it does not cover a repeat.

### R-6 — Unexpected pricing updates

The price depends on width and height only. It is a plain getter, so it recomputes on every template check. The value does not change unless a dimension changes, and the quote is `aria-live`, so a sash change re-announces an unchanged price.

**Requirement:** REQ-10. State which changes may alter the price, and whether the quote announcement is intended on every change. If M3 later adds price modifiers, the announcement rule must already be stated.

### R-7 — Reset inconsistencies

Three reset-like actions exist with three different scopes:

| Action | Scope | Wired? | Anchor |
|---|---|---|---|
| `resetSashes()` | both sashes to 0 | button, `app.html:160` | `app.ts:120-123` |
| `resetSashPositions()` | both sashes to 0, no-op at 0/0, renders only if changed | **not wired** | `component:1957-1965` |
| `resetCameraFraming()` | camera | **not wired** | `component:1945-1948` |

The button's disabled state (`app.html:160`) duplicates the 0/0 condition that `resetSashPositions` also checks. Two definitions of "already reset".

**Requirement:** REQ-11. One definition of "reset", one predicate for "nothing to reset", and a stated scope.

### R-8 — Catalogue mutation and shared configuration objects

If M1's catalogue holds a `defaultConfiguration` object and a store hands that object to consumers, any in-place update changes the catalogue for the life of the page. There is no clone, freeze or copy in the proposal.

**Requirement:** REQ-12. A configuration value handed out by the store is not a reference to catalogue data.

## 5. Requirements for M2

Each requirement has an acceptance criterion that can be tested, and none of them prescribes a class or a file.

| ID | Requirement | Acceptance criterion |
|---|---|---|
| **REQ-01** | A single authoritative configuration value exists for each field | For any edit, exactly one value is authoritative; a test edits each of the 8 fields and reads back one value |
| **REQ-02** | The normalising rules are the same everywhere | The dimension and sash rules are applied by one implementation, and the `App` and component no longer clamp the same value with separate code. A parity test covers both entry points |
| **REQ-03** | A validation result distinguishes four outcomes: accepted, clamped, rejected, unresolved identifier | Four cases produce four distinguishable results. A rejected value is never silently written |
| **REQ-04** | An unknown identifier is reported, not hidden | Setting an unknown finish produces a result that says "fell back", and the three text surfaces stay consistent with each other (the 3D material, the caption, the `aria-label` and the quote agree) |
| **REQ-05** | No cached value becomes a second source of truth | A test changes each field and asserts the component's applied cache equals the authoritative value after one frame |
| **REQ-06** | The draft string has a stated owner and a stated rule | Empty, partial and invalid drafts each have a defined outcome, and the rule is tested at the App level |
| **REQ-07** | The behaviour during typing is stated and tested | A test types `1`, `12`, `120`, `1200` and asserts the defined preview and price behaviour at each step |
| **REQ-08** | The data flow has one direction per field | A drag produces one model update per pointer move, and the render count per move is 1. No test observes more than one write per input |
| **REQ-09** | Material resolution is referentially stable | Assigning the same finish twice requests one render, not two; the existing `component spec:1298-1308` guard still passes |
| **REQ-10** | The pricing inputs are stated | A test asserts that a sash change, a finish change and a glass change each leave the price unchanged, and that a dimension change updates it |
| **REQ-11** | Reset has one definition and one scope | A test asserts the reset scope, the disabled predicate and the post-reset state of every field |
| **REQ-12** | Catalogue data is not mutated by state | A test mutates a configuration twice and asserts the catalogue default is unchanged |
| **REQ-13** | The public `App` surface is preserved or its change is approved | The 13 getters and 8 methods exist with the same behaviour, or the owner approves a documented change |
| **REQ-14** | The existing 75 tests pass unmodified, and the planned M0 cases pass | Process gate: 75/75 before and after each step; the M0 suite green is a precondition, not a result |

## 6. Open decisions for the project owner

| ID | Decision | Why it cannot be made by the implementer | Default if no decision |
|---|---|---|---|
| **D-01** | Empty dimension box: default, previous value, or invalid? | Changes what the user sees while editing, and what "reset" means | keep default (current) |
| **D-02** | Non-numeric input: silent replacement or visible error? | User-facing feedback is a product decision | keep silent |
| **D-03** | Confirm the non-finite rule and the M0 test method (see §3 row 3) | Affects M0 evidence validity | keep default |
| **D-04** | Negative input: silent clamp or warning? | Product decision | keep silent |
| **D-05** | Out-of-range: silent clamp or warning with a range message? | Product decision | keep silent |
| **D-06** | Are decimal dimensions allowed? | `step="10"` says no; the code says yes | keep allowed |
| **D-07** | Unknown identifier: normalise, reject, or pass through? | Changes visible text (M1 review H-5) | decide before M1 |
| **D-08** | Does the `App` setter need the non-finite sash guarantee tested? | Test scope | add one case |
| **D-09** | Are simultaneous sash writes supported? Is the repeated live-region announcement intended? | Product and accessibility decision | not supported; announcement unchanged |
| **D-10** | Scope of reset: sashes only, or the whole configuration? | Product decision, and it changes the button's meaning | sashes only (current) |
| **D-11** | Does M2 own the store, or does M1 introduce it? | The proposal puts it in M1; the milestone definition puts it in M2 | M2 |
| **D-12** | Is a validation message surface required (text, `aria-invalid`, `role="alert"`)? | Accessibility and scope | no new surface in M2 |
| **D-13** | Must `App` remain constructible with `new`? | No baseline test requires it (M1 review H-6) | not required |
| **D-14** | Is camera reset part of configuration reset? | Product decision | no |
| **D-15** | Does the price live region announce on sash changes? | Accessibility decision | keep current |

## 7. Dependencies

| Dependency | Effect on M2 |
|---|---|
| M0 verified | M2's regression gate depends on the M0 suite. No M0 result exists here |
| M1 domain types and catalogue | M2 consumes them. If M1 is reduced as the M1 review recommends, M2's input is smaller and its own scope grows |
| Claude's M1 specification | May settle D-07, D-11 and the identifier policy |
| M3 pricing decisions | REQ-10 must not pre-empt the M3 rules. The price input set is stated, not changed |

## 8. Missing evidence

| Item | Why it matters |
|---|---|
| M0 execution results | Every "planned M0 coverage" cell is declared, not verified |
| M1 specification | The store's contract depends on the domain types it consumes |
| A decision register for D-01 … D-15 | Nine of the fifteen change user-visible behaviour |
| Any measurement of the current render count per drag move | REQ-08 needs a baseline number before it can be asserted |
| Whether `input.value = "Infinity"` survives sanitisation in the test environment | Decides whether M0 `DIM-01` rows 2-3 test what they claim |
| Whether the quote's live-region text is re-announced on a sash change | Needs a device check, not jsdom |

## 9. Summary

- M2 would add a validation surface to an app that has none. All ten scenarios in the matrix currently end in a valid value.
- The two authoritative-behaviour facts M2 must preserve are: dimensions clamp to bounds with the default as the non-finite fallback, and the sash pair is clamped **plus** display-capped.
- Three of the eight state risks (R-2, R-3, R-7) come from the draft string, the commit-on-keystroke rule and the two reset definitions. None of them needs a store to fix, and a store will not fix them by itself.
- Fifteen decisions are listed; nine change what the user sees. Four of them should be settled before M1 code (D-01, D-06, D-07, D-11).
- No M0 or M1 result is claimed, and none of these requirements is implemented.
