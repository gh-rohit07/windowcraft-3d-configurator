# WindowCraft P2 M1 — Independent QA Strategy (Preliminary)

- **Milestone:** P2 M1, Product Domain Types and Catalogue
- **Baseline:** `475951beb55ea1842b17a15744cc69577d7bbc7d`, branch `feature/p17-qa-review`, worktree `C:\Users\sovan\Downloads\Code\windowcraft-ai2`
- **Status:** Preliminary. No M1 code or specification exists at this baseline. Claude's M1 implementation specification was not available when this document was written.
- **Nature of this document:** read-only analysis and test planning. No production file, test, dependency, configuration or existing document was changed.
- **Evidence classes used here:** **STATIC** (this reviewer read the file at `475951b`), **DOC** (a statement in another document, not verified here), **MEASURED** (this reviewer ran a command and read its output).

## 1. What this document is and is not

It is an independent inventory of the current configuration surface (A1), a preliminary test strategy for M1 (A3), and a regression and traceability plan (A4).

It is **not** a second design document, and it does not adopt Antigravity's proposal. The review of that proposal is in `docs/p2-m1-technical-design-independent-review.md`.

It makes no claim about M0. The M0 characterisation tests are *planned* (`p2-m0-implementation-spec-rev6.md`). None of them has been executed in this worktree, and no M0 result is reported as a pass anywhere in this document.

## 2. A1 — Baseline configuration inventory

All line numbers refer to `475951b` in this worktree.

### 2.1 Configuration fields and default values

`App` (`src/app/app.ts`) owns eight writable signals and five derived getters. Every public field is a getter/setter pair over a private signal, so the public surface and the state are not identical, and a test that sets a field passes through clamping.

| # | Field (public) | Type | Default | Backing signal | Anchor |
|---|---|---|---|---|---|
| 1 | `width` | number | 1200 | `_width` | `app.ts:19`, get/set `28-35` |
| 2 | `height` | number | 1000 | `_height` | `app.ts:20`, get/set `37-44` |
| 3 | `widthInput` | string | `'1200'` | `_widthInput` | `app.ts:21`, get/set `46-51` |
| 4 | `heightInput` | string | `'1000'` | `_heightInput` | `app.ts:22`, get/set `53-58` |
| 5 | `frameColor` | string | `'Anthracite'` | `_frameColor` | `app.ts:23`, get/set `60-65` |
| 6 | `glassType` | string | `'Double Glazing'` | `_glassType` | `app.ts:24`, get/set `67-72` |
| 7 | `frontSashOpen` | number | 0 | `_frontSashOpen` | `app.ts:25`, get/set `74-79` |
| 8 | `backSashOpen` | number | 0 | `_backSashOpen` | `app.ts:26`, get/set `81-86` |
| 9 | `frontSashPercent` | number (derived) | 0 | — | `app.ts:88-90` |
| 10 | `backSashPercent` | number (derived) | 0 | — | `app.ts:92-94` |
| 11 | `maxFrontSashPercent` | number (derived) | 100 | — | `app.ts:96-98` |
| 12 | `maxBackSashPercent` | number (derived) | 100 | — | `app.ts:100-102` |
| 13 | `estimatedPrice` | number (derived) | 18000 | — | `app.ts:104-106` |

The default dimension constants are duplicated as literals here and in the component (§2.4, item 1). The two string defaults (`'Anthracite'`, `'Double Glazing'`) appear as literals at `app.ts:23-24` and as fallback constants at `window-preview-3d.component.ts:203-204`.

Derived-value formulas, read from source:

| Derived value | Formula | Anchor |
|---|---|---|
| `frontSashPercent` | `Math.round(_frontSashOpen * 100)` | `app.ts:89` |
| `backSashPercent` | `Math.min(100 - frontSashPercent, Math.round(_backSashOpen * 100))` | `app.ts:93` |
| `maxFrontSashPercent` | `Math.max(0, 100 - backSashPercent)` | `app.ts:97` |
| `maxBackSashPercent` | `Math.max(0, 100 - frontSashPercent)` | `app.ts:101` |
| `estimatedPrice` | `_width * _height * 0.015` | `app.ts:105` |

`backSashPercent` is the only derived value that re-clamps a value that is already clamped in the model. It is a **display quantisation**, not a constraint (see §2.8, G-3).

### 2.2 Dimension constraints

| Constraint | Value | Where it is enforced | Where it is restated |
|---|---|---|---|
| Width default | 1200 | `app.ts:4` | `app.html:51` (`[value]` from `widthInput`), `window-preview-3d.component.ts:85` |
| Height default | 1000 | `app.ts:5` | `app.html:71`, component `:86` |
| Width min / max | 300 / 4000 | `app.ts:6-7`, `clampFinite` `app.ts:173-179` | `app.html:48-49` (`min`, `max`), `app.html:56` (hint text), component `:87-88`, `:1024` |
| Height min / max | 300 / 3000 | `app.ts:8-9`, `clampFinite` `app.ts:173-179` | `app.html:68-69`, `app.html:76` (hint text), component `:89-90`, `:1026` |
| Step | 10 | **Nowhere in TypeScript** | `app.html:50`, `app.html:70` (`step="10"` only) |
| CSS fallback size | 1200 / 1000 | — | `app.css:275-276` (`--ratio-w: var(--window-w, 1200)`) |

Important facts for M1:

1. **`step="10"` is markup only.** No code rounds to the step. `1200.5` is accepted and stored as `1200.5` (`app.ts:159-171` clamps but never rounds). Any M1 catalogue field called `stepMm` must be documented as a UI hint, or it will be read as a constraint and change behaviour.
2. **The bounds are enforced three times** with the same values: App (`app.ts:6-9`), component (`:84-89` used at `:1024-1026` and in the dimension effect `:741-755`), and the HTML attributes. A change to one copy does not change the other two.
3. **`min`/`max` on `<input type="number">` do not block typing.** They affect validation UI and spinner limits only. The handler runs on every `input` event and clamps itself.
4. There is **no** aspect-ratio rule, no minimum panel width, and no maximum combined dimension anywhere in the baseline.

### 2.3 Frame and glass options

Both option sets are keyed by **display label**. There is no identifier distinct from the label, in any layer.

| Frame finish (5) | App default? | `<option>` | CSS rule | 3D preset key |
|---|---|---|---|---|
| Anthracite | yes | `app.html:87` | `app.css:362-366` | `component:207` |
| White | — | `app.html:88` | `app.css:367-371` | `component:225` |
| Jet Black | — | `app.html:89` | `app.css:372-376` | `component:243` |
| Aluminium Grey | — | `app.html:90` | `app.css:377-381` | `component:261` |
| Golden Oak | — | `app.html:91` | `app.css:382-386` | `component:279` |

| Glass type (4) | App default? | `<option>` | CSS rule | 3D preset key |
|---|---|---|---|---|
| Double Glazing | yes | `app.html:103` | `app.css:388-391` | `component:295` |
| Triple Glazing | — | `app.html:104` | `app.css:392-395` | `component:311` |
| Laminated Safety Glass | — | `app.html:105` | `app.css:396-399` | `component:327` |
| Tinted Solar Glass | — | `app.html:106` | `app.css:400-403` | `component:335` |

Three consumers read the same string with different fallback behaviour:

| Consumer | Unknown-value behaviour | Anchor |
|---|---|---|
| `App` signal | stores the string unchanged, no check | `app.ts:60-65`, `67-72` |
| `<select>` binding | shows no selection (`selectedIndex === -1`) | `app.html:85-92`, `101-106` |
| 2D `.window` | `[attr.data-frame]` gets the raw string; no matching CSS rule, so the base `.window` variables apply | `app.html:175-176`, `app.css:271-273` |
| 3D material | falls back to the default preset, silently | `component:959`, `:986` |
| Caption, `aria-label`, quote detail | print the raw string | `app.html:181-190`, `:203-204`, `:223` |

This divergence is not tested anywhere in the baseline. It is inventory item G-1 in §2.8.

### 2.4 Duplicated constants and rules

Eight rules exist in more than one place. Each row states the copies and the divergence risk.

| # | Rule | Copies | Divergence in the copies |
|---|---|---|---|
| 1 | Dimension defaults and bounds | `app.ts:4-9`; `component:84-89` (used `:741-755`, `:1024-1026`); `app.html:48-51`, `:68-71`, hints `:56`, `:76`; `app.css:275-276` | Values identical today. Four edit sites. The CSS copy is a third default for aspect-ratio layout. |
| 2 | Dimension clamping | `app.ts:173-179` (`clampFinite`); `component:1898-1903` (`clampMm`) | Same algorithm. Different callers. The blank-string rule (`''` -> default) exists only in `app.ts:161-166`. The component never sees a blank string, only a number. |
| 3 | Frame finish labels | `app.ts:23`; `app.html:87-91`; `app.css:362-386`; `component:206-292` | Labels double as keys in all four. A label change breaks CSS attribute selectors and the 3D preset lookup at the same time. |
| 4 | Glass type labels | `app.ts:24`; `app.html:103-106`; `app.css:388-403`; `component:294-343` | Same as item 3. |
| 5 | Sash coupling (front + rear <= 1) | `app.ts:181-188` (`clampSashOpen`) plus the display cap at `app.ts:93`; `component:1966-1972` (`clampUnit`), `:1974-1995` (`setInteractiveSashOpen`), `:1997-2036` (`syncSashOpenState`) | Same rule, two implementations, two numeric styles: App rounds to whole percent for display; the component uses a `1e-6` epsilon on fractions. The App also caps the display value at `100 - frontPercent`, which the component does not do. |
| 6 | Pricing formula | `app.ts:105`; `app.html:229` (the note text "width x height x 0.015") | The note is prose in the template. If the formula changes, the note can stay stale and still be shown to the user. |
| 7 | Sash topology (1 fixed + 1 sliding) | `app.html:193-205`; `app.css:296-359`; `component:1015-1140` (assembly) | The 2D schematic hard-codes two sashes and ignores the opening fraction. The 3D assembly builds the same topology from geometry constants. |
| 8 | Physical constants needed for sash travel | `component:110` (`TRACK_BASE_HEIGHT`), `:136` (`MEETING_STILE_OVERLAP`), `:152` (`SASH_HANDLE_CLEARANCE`), used at `:1033-1036` and `:1136` | Single source today. Any M1 kinematics module that needs `maxSashTravelM` must import these five or copy them (§review finding M-5). |

### 2.5 Validation responsibilities

| Input | Validated in `App`? | Validated in component? | Validated in HTML? | Net behaviour |
|---|---|---|---|---|
| `width` (typed) | yes, `app.ts:125-128` -> `159-171` -> `173-179` | yes, `:741-755`, `:1024-1026` | `min`/`max` only | clamp to [300, 4000]; blank or non-finite -> 1200 |
| `width` (blur) | yes, `app.ts:130-139` | — | — | clamp, then rewrite the text box |
| `height` (typed / blur) | yes, `app.ts:141-156` | yes | `min`/`max` | clamp to [300, 3000]; blank or non-finite -> 1000 |
| `frameColor` | **no** | fallback at render time only, `:959` | none (`<select>` restricts input) | any string is stored; the 3D preview silently shows default |
| `glassType` | **no** | fallback at render time only, `:986` | none | same as above |
| `frontSashOpen` (slider) | yes, `app.ts:108-112` -> `181-188` | yes, `:1974-2036` | slider `min`/`max` | clamp to [0, 1 - other], then rewrite the slider value |
| `frontSashOpen` (3D drag) | the component writes the model, not the setter path taken by the slider; the value is already clamped | yes, `:1974-1995` | — | clamp, then write back to the model |
| `backSashOpen` | as above, `app.ts:114-118` | as above | — | as above |
| Cross-field | none | coupled sum only | — | no other cross-field rule exists |
| Unknown identifiers | none | silent fallback | — | inconsistent state, see G-1 |

Two consequences that matter for M1:

- The component is the **only** place that resolves a material from a string. If M1 moves resolution into the domain, two resolvers will exist until the component is changed, and they must agree on all 9 labels plus the unknown case.
- The `App` setters clamp, and the component clamps again on the write-back path. A model value can therefore be changed by the component without the `App` setter running (`app.ts:74-86` is bypassed by `untracked` write-back at `component:2021-2030`).

### 2.6 Configuration-to-rendering dependencies

| Configuration | 2D preview | 3D preview | Text output |
|---|---|---|---|
| `width`, `height` | `[style.aspect-ratio]` `app.html:177`; `--window-w` / `--window-h` `:178-179` | geometry effect `component:741-759` -> `rebuildWindowGeometry()` `:1013` | caption `:203-204`, `aria-label` `:181-190` |
| `frameColor` | `[attr.data-frame]` `app.html:175`, CSS `app.css:361-386` | material effect `component:761-772` -> `applyFrameColor` `:954-979` | caption `:203-204`, `aria-label`, quote detail `:223` |
| `glassType` | `[attr.data-glass]` `app.html:176`, CSS `app.css:387-403` | material effect `component:774-785` -> `applyGlassType` `:981-1000` | caption, `aria-label`, quote detail |
| `frontSashOpen`, `backSashOpen` | **not used**; the 2D schematic ignores openings (`app.html:193-200`) | sash effect `component:787-798` -> `syncSashOpenState` -> `applySashPositions` `:2038-2048` (transform only) | slider `value`, `max`, `aria-valuenow`, `aria-valuetext` `app.html:116-131`, `:138-153`; readouts `:114`, `:136`; hint `:152-155`; reset disabled state `:162` |
| any change | — | one coalesced `requestRender()` per effect | — |

Two invariants the current implementation relies on, which M1 must not break:

1. A geometry rebuild happens only when the **clamped metre dimensions** change (`component:750-755`), not when the raw signal changes. Re-setting `width` to the same clamped value does not rebuild.
2. A material update renders only when the applied preset actually changes (`:963-965`, `:990-992` return `false`). This is what makes an unchanged input a no-op, and it is covered by an existing test (`component spec:1298-1308`).

### 2.7 Configuration-to-pricing dependencies

| Field | Affects price? | Evidence |
|---|---|---|
| `width` | yes | `app.ts:105` |
| `height` | yes | `app.ts:105` |
| `frameColor` | **no** | not read in `estimatedPrice` |
| `glassType` | **no** | not read in `estimatedPrice` |
| sash openings | **no** | not read |

The price is rendered by `{{ estimatedPrice.toFixed(2) }}` at `app.html:226`. The coefficient `0.015` is a placeholder under an approved owner decision (rev6 Q2). The exhaustive reference grid (`p2-m0-rev5-final-preflight.md` §2.2, MEASURED there) shows 1,690,798 of 9,996,401 dimension pairs where `toFixed(2)` differs from exact half-up rounding, so the **exact float expression and operand order matter**. Any M1 pricing abstraction must reproduce `width * height * 0.015` as a single multiply over the integer area.

### 2.8 Gaps found by inspection

| ID | Gap | Evidence | Consequence for M1 |
|---|---|---|---|
| G-1 | Unknown finish or glass identifier is accepted, then rendered three different ways (2D base colour, 3D default preset, text shows the raw string) | `app.ts:60-72`; `app.html:175-176`, `:203-204`, `:223`; `component:959`, `:986` | A resolver with a fallback would **change observable output**. Whether "unknown" should normalise, reject or pass through is an owner decision (§5, Q-2). |
| G-2 | `step="10"` exists only in markup; decimals are accepted | `app.html:50`, `:70`; `app.ts:159-179` | A catalogue `stepMm` field invites unplanned rounding. It must be labelled a hint. |
| G-3 | `backSashPercent` caps at `100 - frontSashPercent`, while the model keeps the un-capped fraction | `app.ts:93` | At front 0.505 and rear 0.495 the model holds 0.495 but the slider shows 49 and the rear max is 49. A single normalised configuration cannot hold both. Existing test: `app.spec.ts:313-337`. |
| G-4 | No `non-finite` representation in any proposed dimension type, yet `NaN` and `Infinity` reach the validators | `app.ts:174-176`; `component:1899-1901`, `:1967-1969` | Two different fallbacks already exist: default dimension for `NaN`, zero for a non-finite sash fraction. M1 must state which applies where. |
| G-5 | The raw input string and the committed number are separate state, and only `App` holds both | `app.ts:21-22`, `:125-156` | An M1 domain model that contains only committed numbers has no place for the draft string. M2 owns it (§M2 report R-2). |
| G-6 | `resetSashes()` bypasses `clampSashOpen` and resets only the sashes | `app.ts:120-123` | There is no full configuration reset. A store-level reset would be new behaviour, not a port. |
| G-7 | The 2D preview ignores sash openings and the width/height CSS fallbacks are a third default | `app.html:193-200`; `app.css:275-276` | Catalogue-driven 2D rendering is a scope increase, not a refactor. |

## 3. A3 — Independent test strategy

### 3.1 Principles

1. **No duplicate coverage.** If the M0 matrix (`p2-m0-implementation-spec-rev6.md` §4.2-§4.3) already asserts a fact, the M1 suite does not assert it again. The M1 suite asserts the *new* contract: catalogue integrity, resolution, delegation equivalence and isolation.
2. **Test the contract, not the implementation.** Assert through `App`, the component inputs and the exported domain functions. Do not assert module file paths, class names or private members.
3. **Every new test must fail before M1 and pass after it.** A test that passes on `475951b` is characterisation, and belongs to M0.
4. **Delegation is proved by equivalence, not by inspection.** If `App` delegates to a domain function, an equivalence test compares old and new outputs on a fixed table; a code review is not enough.
5. **Process gates are separate from tests.** "75/75 still pass" and "build clean" are gates, not test cases.
6. **Do not claim M0 has passed.** The M1 suite depends on M0's harness; that dependency is recorded as a gate, not as a result.

### 3.2 Proposed M1 acceptance scenarios

Twelve new scenarios, 34 cases. "New" means new M1 coverage. The last column states what the scenario must *not* repeat.

| ID | Scenario | Level | Cases | What it asserts | Must not duplicate |
|---|---|---|---|---|---|
| **M1-CAT-01** | Catalogue completeness | pure TS | 3 | The catalogue declares exactly 5 frame finishes, 4 glass types and 1 product entry; the declared id lists and the map keys are equal sets; no entry is present in one collection but missing from the other | M0 `OPT-01` asserts the DOM `<option>` list and order, not the catalogue |
| **M1-CAT-02** | Identifier integrity | pure TS | 3 | All ids are unique across the whole catalogue; every id matches its documented pattern (`finish.*`, `glass.*`, `prod.*`); map size equals the id list length (a duplicate key must not silently overwrite) | nothing covers ids today |
| **M1-CAT-03** | Default configuration satisfies the catalogue | pure TS | 4 | The product's `defaultConfiguration` uses ids that are in `allowedFrameFinishes` and `allowedGlassTypes`; its dimensions are inside the product bounds; its sash fractions satisfy the coupled constraint; the default product id equals the entry key | M0 `DIM-02` and `PRC-01` assert App output, not catalogue self-consistency |
| **M1-CAT-04** | Catalogue equals the baseline constants | pure TS | 5 | Width bounds 300/4000/1200, height bounds 300/3000/1000, and step 10 equal a literal expected table; the literal table itself is derived from the observable App behaviour, not from the catalogue | `app.spec.ts:153` proves App clamps to these values; this proves the *catalogue* declares them |
| **M1-LOOK-01** | Legacy label resolution, all nine | pure TS | 9 | `resolveFrameFinishId` and `resolveGlassTypeId` map each of the 5 + 4 legacy labels to its kit id, and each id back to itself | M0 `U-11` and `PRC-01` use the labels through the DOM; this is the mapping table |
| **M1-LOOK-02** | Unknown identifier resolution | pure TS | 3 | An unknown frame label, an unknown glass label and an empty string resolve to a documented outcome (default, or an explicit error result), **not** to `undefined` and not by throwing an untyped error | M0 `component spec:1298-1308` covers the 3D no-render fallback, not the resolver |
| **M1-DIM-01** | Validator parity with `App` clamping | pure TS | 8 | blank -> 1200 / 1000; `NaN`, `Infinity`, `-Infinity` -> default; `0`, `-500`, `150` -> 300; `5000` -> 4000; `1200.5` -> 1200.5 (no rounding) | M0 `DIM-01` covers the App path; this covers the pure function. If M1 changes App to delegate, the M0 rows become the equivalence half |
| **M1-SASH-01** | Coupled sash constraint parity | pure TS | 5 | front 0.65 / rear 0.6 -> rear 0.35; rear 1.0 / front 0.8 -> front 0; `NaN` -> 0; `Infinity` -> 0; the pair 0.505 / 0.495 stays 0.505 / 0.495 in the model | M0 `SASH-02` and `S-06` cover the component; this covers the shared rule |
| **M1-SASH-02** | Percent display quantisation is preserved | pure TS or App | 3 | at 0.505 / 0.495 the display pair is 51 / 49, `maxBackSashPercent` is 49, and the model still reads 0.495 | `app.spec.ts:313-337` asserts the DOM relation. If the domain exposes a percent function, this asserts its exact values; do not restate the DOM assertions |
| **M1-PRC-01** | Price equivalence on the rounding boundary rows | App + pure TS | 5 | `calculatePrice` equals `App.estimatedPrice` for 1201x999, 301x301, 333x333, 999x1001, 4000x1000, to the cent | M0 `P-03` asserts rendered text and carries the DEFECT labels. This asserts the *new function* against the App on the same rows. Required only if the App delegates |
| **M1-ISO-01** | Dependency isolation | source scan | 2 | no file under the domain and catalogue folders imports `@angular/*` or `three`; no such file imports `App` or the 3D component | nothing |
| **M1-APP-01** | App public contract preserved | App | 2 | the 13 public getters and 8 public methods still exist with their current signatures and default values, and `TestBed.createComponent(App)` still succeeds with the same 75 baseline tests | M0 `U-12` asserts DOM labels; this asserts the TypeScript surface |

Total: 12 declarations, 34 cases. This is a preliminary ceiling: rows that Claude's specification removes (for example, if M1 does not introduce a price function) are dropped, not converted.

### 3.3 Deliberately not re-tested

| Fact | Covered by | Why no M1 copy |
|---|---|---|
| `<option>` order and values | M0 `OPT-01` | Same DOM. An M1 copy would break if only the ordering changed, which is not the M1 contract |
| Caption, `aria-label`, hint text | M0 `U-11` | Unchanged output |
| Price invariance across 20 finish/glass combinations | M0 `PRC-01` | Unchanged output |
| Sash slider max and `aria-valuemax` coupling | `app.spec.ts:249` | Unchanged output |
| Geometry counts, disposal, DPR, camera | M0 SES/OPT/SASH declarations and existing component spec | Unchanged 3D behaviour |
| Build size and budgets | process gate | Not a test |

### 3.4 Test files and levels

| File (proposed) | Level | Needs jsdom? | Needs `TestBed`? |
|---|---|---|---|
| `src/app/domain/catalogue-integrity.spec.ts` | pure TS | no | no |
| `src/app/domain/validation-parity.spec.ts` | pure TS | no | no |
| `src/app/domain/pricing-equivalence.spec.ts` | pure TS, plus one `App` fixture | only for the App half | for the App half |
| `src/app/domain/dependency-isolation.spec.ts` | source scan | no | no |
| `src/app/app-contract.spec.ts` | App | yes | yes |

All five sit under `src/**/*.spec.ts`, so they are inside `tsconfig.spec.json` (`include: ["src/**/*.d.ts", "src/**/*.spec.ts"]`) and inside the default test discovery. No new root-level suite is needed, unlike M0's fingerprint suite.

### 3.5 Dependency-isolation check mechanism

The proposal (`§10`) states purity is "verifiable via static import check / tsconfig". There is no mechanism for that today:

- There is no ESLint configuration in the repository (`ls -a` at `475951b` shows no `eslint*` file).
- `tsconfig.app.json` compiles `src/**/*.ts`; it cannot forbid an import.
- `tsconfig.spec.json` sets `"types": ["vitest/globals"]` only, so a `node:fs` source read would have no type declarations.

Recommended mechanism, which works with the installed runner and needs no new type package: use Vite's `import.meta.glob` with `?raw` in the spec and scan the text.

```ts
const sources = import.meta.glob('./**/*.ts', { query: '?raw', import: 'default', eager: true });
```

Assert that no key under `./catalogue/` or `./domain/` contains `from '@angular/` or `from 'three'`. This is a text check, not a compiler guarantee, and the review should say so. `import.meta.glob` is not currently used in this repository, so the first M1 increment must prove it runs under `@angular/build:unit-test`; that is a small, isolated risk.

### 3.6 Existing test preservation

No M1 test may be placed in, or edit, an existing spec. The 75 baseline cases must run unmodified. Two specific hazards:

1. `app.spec.ts:93` asserts `preview.frameColor() === 'Anthracite'`. If M1 changes the component input to an id, this fails. The component input must stay a label string in M1, or the test must be changed — which is a decision for the owner, not the implementer.
2. `app.spec.ts:249` reads `sashFrontGroup`, `closedSashOffsetX` and `maxSashTravelM` through a private cast. Any M1 extraction that moves these off the component breaks the test at compile time and at run time.

## 4. A4 — Regression strategy

### 4.1 Existing tests most sensitive to M1

| Rank | Test | Sensitivity | Why |
|---|---|---|---|
| 1 | `window-preview-3d.component.spec.ts` (64 cases) | very high | The whole file reads private members (`:53-59` declares the cast shape, including `resetSashPositions`; `:2019` `maxSashTravelM`; `:2133` `closedSashOffsetX`). Any extraction of lifecycle, cache or drag state breaks the cast |
| 2 | `app.spec.ts:249` sash block | very high | Reads three private 3D members; also asserts the display cap |
| 3 | `app.spec.ts:93` | high | Asserts the component receives label strings |
| 4 | `app.spec.ts:104`, `:147-148` | high | Asserts `data-frame` / `data-glass` equal legacy labels |
| 5 | `app.spec.ts:153` (6 rows) | medium | Asserts clamp results through geometry parameters; sensitive to a bounds source change |
| 6 | `component spec:1298-1308` | medium | Asserts the unknown-preset no-render guard; a resolver change alters the path |
| 7 | `component spec:2007-2019` | medium | Asserts travel values; sensitive to a kinematics move |
| 8 | `component spec:2175`, `:2270`, `:2558` | medium | Pointer capture and listener removal; sensitive to a drag-controller extraction |

### 4.2 Traceability matrix

"Planned M0" means declared in `p2-m0-implementation-spec-rev6.md`. It is **not** executed and **not** verified here.

| Requirement | Existing coverage | Planned M0 coverage | Potential M1 impact | Additional M1 verification |
|---|---|---|---|---|
| Five frame finishes available | `app.spec.ts:104` (one), `component spec:1680` (5 rows) | `OPT-01` (DOM list and order) | Catalogue becomes a second source | `M1-CAT-01`, `M1-CAT-04`, `M1-LOOK-01` |
| Four glass types available | `app.spec.ts:104` (one), `component spec:1820` (4 rows) | `OPT-01` | as above | `M1-CAT-01`, `M1-LOOK-01` |
| Frame label to material mapping | `component spec:1680` | — | Resolver duplicates the preset map | `M1-LOOK-01` |
| Default configuration 1200x1000, Anthracite, Double Glazing | `app.spec.ts:85`, `:93` | `U-11`, `PRC-01` | Catalogue default can drift from the App default | `M1-CAT-03`, `M1-CAT-04`, `M1-APP-01` |
| Width bounds 300..4000 | `app.spec.ts:153`, `component spec:641` | `DIM-01` | Bounds can be declared twice and diverge | `M1-CAT-04`, `M1-DIM-01` |
| Height bounds 300..3000 | same | `DIM-01` | as above | same |
| Blank input uses the default | `app.spec.ts:153` row 1 | `DIM-01` row 1 | The blank rule lives only in `App` | `M1-DIM-01` |
| Non-finite dimension uses the default | none | `DIM-01` rows 2-3 | `DimensionsMm` has no non-finite representation | `M1-DIM-01`; see §5, O-3 |
| Decimal dimension is kept | none | `DIM-01` row 4 | `stepMm` may be read as a rounding rule | `M1-DIM-01` |
| Coupled sash clamp | `app.spec.ts:249` | `S-06`, `SASH-02` | Rule duplicated into three implementations | `M1-SASH-01` |
| Display quantisation at half percent | `app.spec.ts:313-337` | none | A single normalised config cannot express it | `M1-SASH-02` |
| Unknown finish or glass identifier | none | none | Resolver fallback changes user-visible text | `M1-LOOK-02`; see §5, Q-2 |
| Price = w x h x 0.015 | `app.spec.ts:85`, `:249` | `PRC-01`, `P-03` | Abstraction can change operand order or rounding | `M1-PRC-01` (only if the App delegates) |
| Price invariant across options | none | `PRC-01` (20 rows) | Catalogue pricing metadata could be wired in early | no M1 copy; rely on M0 `PRC-01` |
| 2D preview attributes | `app.spec.ts:147-148` | `U-11` | Bindings may switch to ids | no new test; gate on the existing cases |
| 3D material update is no-op when unchanged | `component spec:1298-1308` | `OPT-02` (7 rows) | A resolver could return a new object each time and defeat identity checks | no new test; watch the existing guard |
| Domain has no Angular or Three.js import | none | none | First violation appears here | `M1-ISO-01` |
| App public API unchanged | implicit in the 75 cases | none | Delegation could change a getter | `M1-APP-01` |
| Geometry and disposal invariants | `component spec:450`, `:1398`, `:2513` | `SES-05`, `OPT-02` | Extraction risk | no new test; gate on the existing cases |

### 4.3 Gate sequence for M1

1. M0 verified and accepted (owner gate; not this reviewer's to close).
2. Baseline green: 75/75, unmodified.
3. Add pure domain and catalogue code with no `App` or component change. All 75 still green. Run `M1-CAT-*`, `M1-LOOK-*`, `M1-DIM-01`, `M1-SASH-01`, `M1-ISO-01`.
4. Delegate one `App` field at a time, with `M1-PRC-01` and `M1-APP-01` in place before the first delegation.
5. After each step: 75/75 unchanged, plus M0's expected 146 ordinary cases, plus the M1 suite.
6. `ng build` exit 0; `app.css` under the 8 kB error budget (`angular.json:40-43`).
7. Any step that needs an existing test changed stops and returns for owner approval.

## 5. Missing evidence and decisions needed

| ID | Missing evidence or decision | Owner of the answer |
|---|---|---|
| O-1 | Claude's M1 specification is not available. Scenario rows assume a domain layer plus a catalogue; the actual shape may be smaller | Claude / project owner |
| O-2 | Is M1 allowed to change `App`'s public `frameColor` / `glassType` from labels to ids? The baseline tests assume labels | project owner |
| O-3 | Does M1 normalise an unknown identifier, reject it, or pass it through as today (G-1)? | project owner |
| O-4 | Is `stepMm` a constraint or a hint? The baseline accepts decimals (G-2) | project owner |
| O-5 | Does M2 own the draft string and the store, or does M1 already introduce a store? The proposal's §9 mixes them | project owner |
| O-6 | M0 has not been executed or verified in this worktree. No M0 pass is assumed | Antigravity, then this reviewer |
| O-7 | `import.meta.glob` is unproven under `@angular/build:unit-test` (§3.5) | implementation |
| O-8 | No performance baseline exists for a pure domain layer; none is needed, and none is claimed | — |

## 6. Summary

- The baseline configuration surface is 13 public fields, 8 duplicated rules and 2 validators that clamp the same dimensions.
- The three risks that matter most for M1 are: label-as-identifier coupling, the sash display quantisation that a single normalised configuration cannot hold, and private-member access in the existing component spec.
- The proposed M1 suite is 12 declarations and 34 cases, all new, none duplicating M0.
- M1 readiness cannot be assessed until Claude's specification exists and M0 is verified. This document makes no readiness claim.
