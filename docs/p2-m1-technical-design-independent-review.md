# WindowCraft P2 M1 — Independent Review of the Technical Design Proposal

- **Document reviewed:** `C:\Users\sovan\Downloads\Code\windowcraft-ai1\docs\p2-m1-technical-design-proposal.md` (671 lines, dated 2026-12-06, status "Provisional Design Preparation — Read-Only Exercise — Not Approved for Implementation Yet")
- **Baseline for every code claim:** `475951beb55ea1842b17a15744cc69577d7bbc7d` in `C:\Users\sovan\Downloads\Code\windowcraft-ai2`
- **Reviewer position:** independent. The proposal is Antigravity's document. Claude's M1 specification was not available, so this review does not assume the specification will adopt any part of the proposal.
- **Evidence classes:** **STATIC** (this reviewer read the file at `475951b`), **DOC** (a claim in a document, not verified here), **FRAMEWORK** (documented framework behaviour, not measured here).
- **No claim is made that M0 or M1 has passed.** No M0 test has been executed in this worktree.

## 1. Method

1. Read the proposal in full.
2. Re-checked every source anchor it cites against `475951b`. The anchors were accurate: `app.ts:4-9`, `:18-189`, `:104-106`, `:159-171`, `:173-179`, `:181-188`; `component:84-89`, `:1898-1903`, `:1966`, `:203`, `:206-292`, `:204`, `:294-343`; `app.css:362-402`.
3. Compared each proposed type and rule against the behaviour the baseline actually has.
4. Classified each finding by severity and gave the evidence.

Severity scale: **CRITICAL** stops M1 or corrupts another milestone; **HIGH** will cause a regression or an unverifiable contract; **MEDIUM** adds risk or cost without an immediate defect; **LOW** is a clarity or hygiene issue.

## 2. Findings by severity

| Severity | Count | IDs |
|---|---|---|
| CRITICAL | 2 | CR-1, CR-2 |
| HIGH | 6 | H-1 … H-6 |
| MEDIUM | 9 | M-1 … M-9 |
| LOW | 4 | L-1 … L-4 |

---

## 3. CRITICAL findings

### CR-1 — The M1.0 helper consolidation collides with the M0 helper files

**Severity:** CRITICAL. **Type:** compatibility and coordination.

The proposal's §9 M1.0 says: "Extract `MockResizeObserver`, `MockIntersectionObserver`, `mockAnimationFrames`, `createFakeRenderer`, `createFakeEnvironment`, and geometry inspection helpers into `testing/`". Its §7 tree lists exactly two helper files: `testing/browser-mocks.helper.ts` and `testing/three-preview.helper.ts`.

M0 rev6 §6.1 already creates root-level `testing/three-preview.helper.ts` and `testing/browser-mocks.helper.ts`, with the same names, and requires the markers `M0-HELPER-MARKER-THREE-PREVIEW` and `M0-HELPER-MARKER-BROWSER-MOCKS`. rev6 also uses those markers in an implementation gate (§7.4) that checks the built output.

**Evidence:** rev6 §6.1 table; rev6 §7.4; proposal §7 directory tree; proposal §9 step 1.

**Consequence:** two agents will write the same two file paths with different exported APIs. There are three possible outcomes, and all three are bad:

1. M1 overwrites M0's helpers and breaks the M0 suite and its marker gate.
2. M1 creates differently-named helpers, and the repository ends up with two copies of every mock.
3. M1 edits M0's helpers, which makes an M0 deliverable a moving target during M0 verification.

**Recommendation:** M1.0 is removed from M1. Helper ownership belongs to M0. If M1 needs a new helper, it adds a new file with a distinct name and does not touch the three M0 helpers.

### CR-2 — The proposed M1 scope contains M2 work and an unplanned refactor, and that refactor invalidates the M0 test contract

**Severity:** CRITICAL. **Type:** scope violation and test-compatibility.

M1 is defined as "Product Domain Types and Catalogue". The proposal's §9 does five more things:

| Step | What it does | Why it is outside M1 |
|---|---|---|
| M1.3 | Introduces `ConfiguratorStore` and makes `App` delegate to it | M2 is "Configuration Store and Validation". This is M2's core deliverable |
| M1.4 | Extracts `BoundedGeometryCache`, `PersistentMaterialRegistry`, `SlidingWindowAssemblyBuilder`, `SashDragController` and `ThreeLifecycleController` from the component | No milestone in P2 M0-M3 assigns this. It is a large, unplanned refactor of the 2,563-line component |
| M1.5 | Drives the `<select>` options and possibly the CSS from the catalogue | UI rewiring. M2 owns the configuration surface |
| §4-§5 | Six product families, hardware, accessories, `matrix-plus-modifiers` pricing | M2+ and M3 |
| §6.2 | `computeSlidingKinematics` moved out of the component | Not in the M1 definition |

M1.4 also breaks the M0 test contract by construction. M0 rev6 §4.6 grants twelve narrow private accesses, and every one of them is a field or method on `WindowPreview3dComponent`:

| M0 register entry | Member | Effect if M1.4 moves it |
|---|---|---|
| P-1 | `activeSashDrag.mode` | field is gone |
| P-2 | `intersectDragPlane` | method is gone |
| P-3 | `activeSashDrag` | field is gone |
| P-4 | `resetSashPositions` | method is gone |
| P-5 | `scene` | field is gone |
| P-6 | `dispose` | method is gone |
| P-7 | `controls` | field is gone |
| P-8 | `rebuildWindowGeometry` call count | method is gone |
| P-9 | `unavailable` | signal is gone |
| P-10 | `sashFrontGroup`, `sashBackGroup`, `windowGroup` | fields are gone |
| P-11 | `closedSashOffsetX`, `maxSashTravelM` | fields are gone |
| P-12 | `camera` | field is gone |

The existing component spec has the same exposure: `component spec:53-59` declares the private cast shape, including `resetSashPositions`, and `:2019`, `:2133` read `maxSashTravelM` and `closedSashOffsetX`.

**Evidence:** rev6 §4.6 (P-1 … P-12); `component spec:53-59`, `:2019`, `:2133`; proposal §8.1 item 3 (which acknowledges the risk but offers only "keep façade references", i.e. keep the fields, which defeats the extraction).

**Consequence:** if M1.4 runs, roughly 30 M0 cases and about 15 existing component cases must be rewritten. That is not a regression-free increment, and it cannot be done while M0 verification is in flight.

**Recommendation:** M1 ends at domain types, the catalogue and the resolvers. The store, the UI rewiring and any 3D extraction are deferred and scheduled explicitly. Acceptance criterion "Extensible Family Strategy" (§10) is removed from M1.

---

## 4. HIGH findings

### H-1 — The pricing abstraction can change the rendered price, and the proposal's parity claim is not testable as written

**Severity:** HIGH. **Type:** potential regression.

The proposal introduces `PricingModelSpec` with `{ kind: 'area-rate', ratePerSqMm: 0.015 }` and a `calculatePrice` that returns a `PriceBreakdown` with `lineItems`. It claims `total === widthMm * heightMm * 0.015` exactly.

The baseline price is one float multiply followed by `toFixed(2)`:
- `app.ts:105`: `_width * _height * 0.015`
- `app.html:226`: `estimatedPrice.toFixed(2)`

The `toFixed(2)` boundary is not academic. The exhaustive grid in `docs/p2-m0-rev5-final-preflight.md` §2.2 (measured in this worktree, three runs) reports **1,690,798 of 9,996,401 pairs** where `toFixed(2)` differs from exact half-up rounding. Every one of those pairs sits on a binary-float boundary. A change from `(w * h) * 0.015` to any algebraically equal but differently associated expression, or an intermediate `mm` to `m` conversion, moves some of those 1.69 million boundary cases by one cent.

**Evidence:** `app.ts:105`; `app.html:226`; `p2-m0-rev5-final-preflight.md` §2.2 and §6.11 measured output.

**Additional problem with the name:** `ratePerSqMm: 0.015` is dimensionally correct (price per square millimetre) but reads as a per-square-metre rate to anyone who works with price lists. A single misplaced unit conversion changes the total by a factor of 10^6. The placeholder coefficient is under an approved owner decision (rev6 Q2) precisely because it is not a commercial rate.

**Recommendation:** M1 ships no pricing engine. If a price function is required, it must be `widthMm * heightMm * 0.015` verbatim, with no unit normalisation, no line items and no multiplier plumbing, and it must be proved equal to `App.estimatedPrice` on the five boundary rows that M0 `P-03` already uses.

### H-2 — The sash display quantisation cannot be represented by one normalised configuration

**Severity:** HIGH. **Type:** missing domain constraint.

`app.ts:93` computes `backSashPercent = Math.min(100 - frontSashPercent, Math.round(_backSashOpen * 100))`. That is a second clamp, applied only to the displayed value, on top of the model clamp in `clampSashOpen` (`app.ts:181-188`).

At front `0.505` and rear `0.495`:
- model: front `0.505`, rear `0.495`, sum `1.0`
- display: front `51`, rear `round(49.5) = 50`, capped to `100 - 51 = 49`
- `maxBackSashPercent` = `49`

So the model holds `0.495` while the UI shows `49`. The existing test asserts the DOM relationship (`app.spec.ts:313-337`: `frontSlider.max === aria-valuemax`, `frontVal + backVal <= 100`, `backVal <= backMax`).

The proposal's `SashConfiguration` for `sliding-dual` holds `frontOpenFraction` and `backOpenFraction`, and `ValidationResult.normalized` holds one normalised configuration. There is no field for the display-capped percentage, and no `ConfigurationConstraint` models it. If M1 normalises the configuration, either the cap moves into the model (which changes the stored fraction and therefore the 3D position) or it is lost (and the slider shows 51 + 50 = 101 against a max of 49).

**Evidence:** `app.ts:88-102`, `:181-188`; `app.spec.ts:303-337`; proposal §4.4 (`coupled-travel-sum`, `maxCombinedFraction: 1`) and §4.2 (`SashConfiguration`).

**Recommendation:** the domain exposes the fraction pair **and** a separate pure percentage function with the cap. The normalised configuration must not absorb the display cap. `M1-SASH-02` in the QA strategy asserts the exact pair.

### H-3 — The catalogue declares the dimension bounds twice and therefore fails its own single-source criterion

**Severity:** HIGH. **Type:** internal contradiction and identifier/rule stability.

In the proposal's own example (§5.2), `SLIDING_WINDOW_2P_ENTRY` contains:

- `dimensionBounds: { width: { minMm: 300, maxMm: 4000, defaultMm: 1200, stepMm: 10 }, height: {...} }`
- and, in `constraints[0]`, `kind: 'dimension-bounds'` with **the same object literal typed again**.

Two copies of the same numbers in one object. Swapping one and not the other produces a catalogue whose validator and whose UI disagree, and nothing detects it. This is exactly the duplication class the proposal set out to remove (its §2.3 lists dimension bounds as duplication #1).

**Evidence:** proposal §5.2 (both literals), §10 ("Dimension bounds … exist in one canonical domain/catalogue location"), §2.3 row 1.

**Recommendation:** one `dimensionBounds` per product. The constraint either references it by id or is derived from it. `M1-CAT-04` asserts the single source against a literal expected table.

### H-4 — Renderer and CSS data are placed inside the "pure domain" catalogue

**Severity:** HIGH. **Type:** layering leak.

The acceptance criterion says the domain and catalogue contain no `@angular/*` or `three` imports. That is a check on import statements. It does not make the layer pure. The proposal's `FrameFinishSpec` carries:

- `pbr: FrameFinishPbrSpec` with `colorHex`, `metalness`, `roughness`, `clearcoat`, `clearcoatRoughness`, `envMapIntensity` and six more `mullion*` mirrors: these are Three.js `MeshPhysicalMaterial` inputs, and they mirror `component:206-292` field for field.
- `swatchCssHex`, `edgeCssRgba`: CSS strings that duplicate `app.css:362-386`.
- `GlassTypeSpec.swatchCssGradient`: a CSS gradient string that duplicates `app.css:388-403`.

So the "pure" catalogue is the meeting point of the domain, the renderer and the stylesheet. The isolation test in the QA strategy (`M1-ISO-01`) can pass while the layering is still wrong.

There is a second problem: `swatchCssGradient` and `swatchCssHex` will have **no consumer** in M1, because the 2D preview keeps using `[attr.data-frame]` and `app.css`. A value with no consumer and a duplicate elsewhere drifts silently.

**Evidence:** proposal §4.1 interfaces, §5.2; `app.css:362-403`; `component:206-343`.

**Recommendation:** in M1 the catalogue holds identity, label, and the values that a **consumer written in M1** actually reads. Renderer presets and CSS swatches stay where they are until a milestone removes the old copy in the same change set. If they are included, `M1-CAT-05` must assert they are byte-equal to the current component presets and CSS values.

### H-5 — The proposed unknown-identifier fallback changes user-visible output

**Severity:** HIGH. **Type:** behaviour change disguised as compatibility.

The proposal's §3 bridge states: an unknown value "returns family default (`'finish.anthracite'`), preserving exact P1 fallback semantics verified in `window-preview-3d.component.spec.ts#L1289-L1308`".

That test verifies the **3D material** fallback. The fallback is not uniform across the baseline:

| Surface | Current behaviour for an unknown value | Anchor |
|---|---|---|
| `App.frameColor` | stores the string | `app.ts:60-65` |
| 2D `.window` | `data-frame` gets the raw string, no CSS rule matches, base `--frame` applies | `app.html:175`; `app.css:271-273` |
| 3D material | default preset, silently | `component:959` |
| Caption | prints the raw string | `app.html:203-204` |
| Preview `aria-label` | prints the raw string | `app.html:181-190` |
| Quote detail | prints the raw string | `app.html:223` |

If M1 resolves the identifier before it reaches the template, all three text surfaces change from the entered string to `Anthracite`. That is observable, and no existing test would catch it, because no test sets an unknown value on `App`.

**Evidence:** the table above.

**Recommendation:** the resolver returns a result object (`{ id, source: 'id' | 'label' | 'fallback' }`), and `App` keeps the raw string on the display path until the owner decides (QA strategy O-3). The proposal's claim of "exact P1 fallback semantics" is withdrawn.

### H-6 — The `new App()` mitigation does not work, and the constraint it protects is not evidenced

**Severity:** HIGH. **Type:** incorrect mitigation and an invented requirement.

Proposal §8.1 item 1 and §8.2 row 2 require `new App()` to stay constructible and propose:

```ts
private readonly store = inject(ConfiguratorStore, { optional: true }) ?? new ConfiguratorStore();
```

Two problems.

1. **The code does not do what it says.** `inject()` must run in an injection context (constructor or factory). The `optional` option controls a missing provider, not a missing context. A field initialiser that calls `inject()` throws `NG0203` when the class is constructed with `new`. **FRAMEWORK** (Angular documented behaviour), not measured here.
2. **The constraint has no baseline evidence.** The only test that creates `App` uses `TestBed.createComponent` (`app.spec.ts:80`). No existing test, and no M0 test in rev6, calls `new App()`.

**Evidence:** `app.spec.ts:80`; `app.spec.ts:57-69` (the fixture helper uses `TestBed`); rev6 §4.3 (no test constructs `App` directly).

**Recommendation:** drop the optional-injection design. If `App` takes a store, take it through a constructor parameter with a default, or do not take it in M1 at all (see CR-2, M2 owns the store). Then either the requirement is dropped, or a test is added that makes it real.

---

## 5. MEDIUM findings

### M-1 — Identifier uniqueness is not enforced by the type system or by the catalogue structure

`ProductId = \`prod.${string}\`` and the five sibling types are template-literal types. They constrain the prefix only. `'finish.anthracite'` and `'finish.anthracite'` are the same type, and a typo is still a valid `FrameFinishId`. `ReadonlyMap` is also a runtime `Map`: a duplicated key in the constructor array silently overwrites the earlier entry, and `ReadonlyMap` only removes the `.set` method from the type, not from the object.

**Evidence:** proposal §4.1, §5.1.

**Recommendation:** build each map from an `as const` array of entries, check `map.size === entries.length` at module load or in a test, and assert the id patterns. This is `M1-CAT-02`.

### M-2 — Six product families, hardware, accessories and a matrix pricing model are unused abstractions at M1

`SashConfiguration` has six variants, one of which (`sliding-dual`) can exist. `PricingModelSpec` has a `matrix-plus-modifiers` variant with four record maps. `AccessoryOptionSpec` has compatibility predicates and quantity. None of this is reachable in M1, and the M3 report is provisional with a long list of open decisions.

**Evidence:** proposal §4.2, §4.3, §5.1, §5.2; `docs/p2-m3-pricing-requirements-research.md` §11 (open decisions).

**Recommendation:** M1 defines only what exists. New family variants arrive with the milestone that implements them. A type union with unreachable members cannot be tested, so it carries no verification value.

### M-3 — `computeSlidingKinematics` needs five 3D geometry constants

`maxSashTravelM` and `closedSashOffsetX` are computed from `MEETING_STILE_OVERLAP` (`component:136`), `SASH_HANDLE_CLEARANCE` (`:152`), `TRACK_BASE_HEIGHT` (`:110`) and profile widths, at `:1131-1136`. A pure kinematics module must either import those constants (domain depends on renderer constants) or declare its own copies (a new duplication). The proposal does not say which.

**Evidence:** `component:1033-1036`, `:1136`; proposal §6.2 item 1.

### M-4 — No representation for a blank or non-finite dimension, although both occur

`DimensionsMm { widthMm: number; heightMm: number }` can hold `NaN`. The baseline has two different non-finite policies: dimensions fall back to the default (`app.ts:174-176`, `component:1899-1901`), sash fractions fall back to `0` (`component:1967-1969`). Blank input maps to the default only in `App` (`app.ts:161-166`). The proposal's `validateConfiguration` "normalizes dimensions" without stating either rule.

**Evidence:** the four anchors above.

### M-5 — The App label contract is not frozen

§8.1 item 1 lists `frameColor` and `glassType` among the public members to preserve, but not their value domain. Combined with the `legacyLabel` field and the id-based configuration, the natural reading is that `App.frameColor` becomes an id. That would break `app.spec.ts:93` and `:147-148`.

**Recommendation:** state explicitly that in M1 `App.frameColor` and `App.glassType` remain the legacy label strings, and that the component inputs remain `string` labels.

### M-6 — `ValidationResult.valid` has no defined meaning when `normalized` is always present

Every result carries a `normalized` configuration, including when `valid === false`. Two downstream consumers (pricing, 3D) then have to decide whether to use it. The severity union (`error` / `warning` / `clamped`) suggests an invalid result is still usable, but nothing says so.

**Recommendation:** either `valid: false` means "do not use `normalized`" (and then it should be optional), or the type states that `normalized` is always safe and `valid` only reports issues. One sentence fixes it; without it, two implementations will differ.

### M-7 — Three compatibility constraints are collapsed into one `kind`

`kind: 'finish-compatibility' | 'glass-compatibility' | 'accessory-compatibility'` is one variant with three names. An issue's `code` therefore cannot be derived from `kind`, and exhaustive switching on `kind` cannot separate the three. This is a modelling error that will produce unreadable validation code.

### M-8 — Nothing prevents a consumer from mutating the catalogue

`ProductCatalogue` is typed `ReadonlyMap`, but the underlying objects are plain and mutable. `defaultConfiguration` is a shared object reference; any store or 3D code that mutates in place mutates the catalogue for the whole session.

**Recommendation:** `Object.freeze` the spec objects and the maps, or expose accessor functions and keep the data module-private.

### M-9 — `thicknessMm` is invented data with no baseline source

`GlassTypeSpec.thicknessMm` has no counterpart in `475951b`; the glass presets carry optical values only (`component:294-343`). Any number put there is an unverified physical claim that M3 pricing may later consume.

**Recommendation:** omit it from M1, or mark it explicitly as unverified and give it no consumer.

---

## 6. LOW findings

| ID | Finding | Evidence | Note |
|---|---|---|---|
| L-1 | Three naming vocabularies for one concept: `sliding-dual` (sash kind), `sliding-window` (family), `sliding-window-2p` (product) | proposal §3, §4.2 | Rename or document the distinction in one table |
| L-2 | `version: 1` is a literal with no migration or compatibility policy | proposal §5.1 | A single comment stating what a version change means is enough for M1 |
| L-3 | The proposal does not state where M1 stops for CSS; §8.1 item 5 acknowledges the 8 kB `anyComponentStyle` budget but no step assigns it | `angular.json:40-43`; proposal §8.1.5 | Put the CSS migration in the step that owns it |
| L-4 | `allowedHardware` / `allowedAccessories` are declared and never read in M1 | proposal §5.2 | Dead data invites drift; omit until consumed |

## 7. What the proposal gets right

These parts are accurate against `475951b` and should survive into the specification:

1. The inventory of seven duplicated rules (§2.3) matches this reviewer's independent inventory of eight. The seventh rule the proposal adds (2D versus 3D sash topology) is real: `app.html:193-200` ignores openings.
2. The observation that labels act as keys in TypeScript, HTML, CSS and the 3D preset map at the same time is correct and is the central coupling problem.
3. The anchor citations are accurate (checked in §1 above).
4. The identification of `app.css` budget pressure (`7.05 kB` compiled against an 8 kB error limit) is correct; the limit is at `angular.json:40-43`.
5. The preference for typed TypeScript catalogue modules over runtime JSON is sound for this project: no loader, no async bootstrap, and compile-time checking.
6. The proposal correctly proposes **no** change to `WEBGL_RENDERER_FACTORY` and `SCENE_ENVIRONMENT_FACTORY`, which the entire test harness depends on.

## 8. Scope boundary

Confirmed by this review:

| Area | M1 | M2 | M3 | Not scheduled |
|---|---|---|---|---|
| Domain types, ids, catalogue data for the single existing product | yes | — | — | — |
| Legacy label resolvers | yes | — | — | — |
| Catalogue integrity and isolation tests | yes | — | — | — |
| `ConfiguratorStore`, App delegation | — | yes | — | — |
| Draft string state, validation UI, reset semantics | — | yes | — | — |
| Catalogue-driven `<select>` options and CSS variables | — | yes | — | — |
| Price rules, modifiers, commercial coefficients | — | — | yes | — |
| Component extraction (cache, builder, drag, lifecycle) | — | — | — | **yes** |
| Six product families, hardware, accessories | — | — | — | **yes** |

## 9. Conditions for M1 approval

M1 should not be approved for implementation until:

1. Claude's specification exists and states the M1 boundary (CR-2).
2. Helper ownership is assigned to M0 and M1.0 is removed (CR-1).
3. The owner decides the label contract (M-5) and the unknown-identifier behaviour (H-5).
4. The dimension bounds have a single declaration per product (H-3).
5. The sash display quantisation has a home outside the normalised configuration (H-2).
6. Pricing is either out of M1 or reduced to the literal expression (H-1).
7. The renderer and CSS payload question is decided: in the catalogue with a consumer, or deferred (H-4).
8. The `new App()` requirement is dropped or made real with a test (H-6).
9. The isolation check has a stated mechanism, not a `tsconfig` claim (§3.5 of the QA strategy).

## 10. Missing evidence

| Item | Why it matters |
|---|---|
| Claude's M1 specification | The primary input to any M1 readiness judgement; not present at review time |
| M0 execution results | M1's gate is "the M0 suite passes". No M0 result exists in this worktree, and none is claimed |
| Any measured M1 prototype | All claims here are about a document, not about running code |
| Owner decisions on unknown identifiers, decimals, and the label contract | Three of the nine conditions depend on them |
| A decision on whether `App` ever needs to be constructed with `new` | H-6 cannot be settled from the baseline |

## 11. Summary

Two critical findings: a file-level collision with M0's helpers, and a scope that includes M2's store plus an unplanned component refactor that invalidates twelve M0 private-access grants and about 15 existing cases.

Six high findings, of which three are regressions waiting to happen: the pricing expression, the sash display quantisation, and the unknown-identifier fallback that would change visible text.

The proposal's factual inventory of the baseline is accurate. Its architecture is ahead of its milestone. M1 should be reduced to "ids, catalogue, resolvers, and tests", with everything else scheduled explicitly.
