# P2 M1 — Architecture Decision Register (DRAFT)

- **Companion to:** `p2-m1-implementation-spec-draft.md`
- **Date:** 2026-12-13
- **Baseline:** `475951b` (archive). Earlier documents cite `933ea26` in places; see §C.
- **Status:** Draft. No decision here authorises M1 implementation.

## Legend

| Status | Meaning |
|---|---|
| **Approved** | Stated as approved in a supplied document (M0 Rev 6 §3, or the approved P2 architecture as the assignment describes it). |
| **Recommend — approval required** | This draft's recommendation. No approval record was supplied. |
| **Deferred** | Belongs to a later milestone. Recorded so M1 does not pre-empt it. |
| **Pending** | Needs an input that does not yet exist. |

**Basis note.** The supplied materials contain no approval record for the companion-document decisions D-1…D-10 and P-1…P-7. Those are treated as recommendations. Only the items in §A are treated as approved.

---

## A. Decisions already approved

| ID | Decision | Source | Effect on M1 |
|---|---|---|---|
| A-01 | Layered P2 architecture: pure domain and catalogue; `ConfiguratorStore` (M2); pricing engine (M3); render adapter (M4); Three.js isolated in the component | Approved P2 architecture (companion §3.1; roadmap §4) | M1 creates only the domain and catalogue layers |
| A-02 | Catalogue entities are identified by stable ids, not display labels | Approved architecture principle (companion §4; roadmap M1). Exact format is AD-02 | Ids added; labels stay as wire values (AD-03) |
| A-03 | Behaviour-preserving milestones: M1 has no user-visible change | Roadmap guardrail 2 and M1 definition | Gate G-M1-10 and §9.7 checklist |
| A-04 | Protected behaviour R-1…R-15 and the M0 characterisation suite are gates | Roadmap §2; M0 §4 | Stop conditions §9.4 |
| A-05 | M0 Revision 6 is approved, and decisions Q1–Q6 apply | M0 Rev 6 §1, §3 | M0 precedes M1; Q1 (no production fixes in characterisation) applies |
| A-06 | M1 implementation is **not** authorised; M0 must complete first | Assignment; M0 Rev 6 header | Preconditions P-1…P-8 (spec §9.1) |
| A-07 | No new npm dependencies unless a milestone approves one | Roadmap guardrail 5 | §5.4 lists the only new module edges |

---

## B. Conflicts between the inputs, and how this draft resolves them

| # | Topic | Source A | Source B | Resolution in this draft |
|---|---|---|---|---|
| C-01 | M1 scope | Antigravity proposal §9: M1.0 helper consolidation, M1.1 domain and catalogue, M1.2 validation, pricing and kinematics, M1.3 store and App delegation, M1.4 3D builder, cache, drag and lifecycle extraction, M1.5 catalogue-driven options | Roadmap M1: "Domain types and catalogue extraction"; assignment: "Do not combine M1 with later milestones" | **Roadmap governs.** Only M1.1 and the option/limit wiring of M1.5 are kept (AD-12–AD-15, AD-16) |
| C-02 | Directory | Proposal §7: `src/app/domain/`, `catalogue/`, `state/`, `window-preview-3d/` | Roadmap M1 and companion §3: `src/app/configurator/…` | `src/app/configurator/**` (AD-09) |
| C-03 | Identifier format | Proposal §3: `finish.anthracite`, `glass.double-glazing`, `prod.sliding-window-2p`, `hw.*`, `acc.*`, `rule.*` | Companion §4.8 and §6.1 examples: `anthracite`, `double-glazing`, `sliding-two-sash-v1` | Plain kebab-case (AD-02) |
| C-04 | Family and model names | Proposal: family `sliding-window`, product `prod.sliding-window-2p` | Companion §4.1: family `sliding`, model `sliding-two-sash-v1` | Companion names (AD-08) |
| C-05 | Sash naming in the domain | Proposal §4.2: `front`/`back` in `SashConfiguration` | Companion §4.5 and D-6: domain `front`/`rear`, renderer `back` | `front`/`rear` in domain (AD-25) |
| C-06 | Preset shape | Proposal §4.1: `FrameFinishPbrSpec` with `colorHex`, `mullionColorHex`, etc. | Roadmap M1: "Render presets moved, unchanged"; archive shape `FrameMaterialPreset` with `color`, `mullionColor`, etc. | Moved unchanged (AD-10) |
| C-07 | Pricing types in the catalogue | Proposal §5.1: `PricingModelSpec` on the catalogue entry; §5.2 M1.2 pricing | Roadmap M3 (pricing); pricing §1 and P-6 (preserve placeholder until M3) | Excluded from M1 (AD-12) |
| C-08 | Store | Proposal M1.3 | Roadmap M2 | M2 (AD-14) |
| C-09 | Validation and clamp consolidation | Proposal M1.2 (`validateConfiguration`, clamps moved) | Roadmap M2; KD-4 normalisation policy | Constants only in M1 (AD-13) |
| C-10 | Helper consolidation | Proposal M1.0: extract helpers from existing specs | M0 gate 3 and forbidden-path list: existing specs unchanged; assignment: "Do not modify the existing project" beyond M1 scope | Deferred (AD-16) |
| C-11 | Extra hardware, accessory, constraint types | Proposal §4.3, §4.4 | Roadmap M6 (hardware and accessories); roadmap §5 D-4; companion §4.6 "Accessory" is illustrative | Excluded (§3.10 of spec) |
| C-12 | Six product families in a discriminated union | Proposal §4.2–4.3 | Assignment: "Do not introduce additional product families during M1"; roadmap M7 | Sliding only (AD-01) |
| C-13 | Baseline commit | Roadmap, companion, pricing: `933ea26` | M0 Rev 6, proposal, assignment: `475951b` | `475951b`. Earlier anchors are not reused (spec §2.10) |
| C-14 | "Missing" inputs | Roadmap §8, pricing §11.3, companion §10.3: `tsconfig.app.json`, `tsconfig.spec.json`, `package-lock.json`, `public/` missing | Archive `475951b` contains all four | Closed for the archive. Compile of the new specs under `tsconfig.spec.json` is still unexercised (see OR-03) |
| C-15 | Line anchors | Roadmap §3, companion §1.4–1.6, pricing §1 | Archive | Archive values used (spec §2.10) |
| C-16 | Acceptance count | Proposal §10: "All 75 P1 tests pass" | M0 §9.3: ordinary suite is 146 after M0 | M1 gated on the post-M0 count (spec §8.6) |
| C-17 | Test placement for pure tests | Proposal §6.2: `testing/` helpers at repo root | M0 §5.2: `testing/` is for the separate fingerprint suite; ordinary suite discovers `src/**` | Pure M1 specs under `src/app/configurator/**` (AD-24) |
| C-18 | Boundary enforcement | Proposal §10: "static import check / tsconfig" | `tsconfig.spec.json` has `types: ["vitest/globals"]`, so Node built-ins are not type-available in specs | Grep gate, not a Vitest test (AD-23) |

---

## C. Decisions requiring project-owner approval (M1)

Each entry gives the options, the recommendation and the milestone affected.

### AD-01 Product scope
- **Question.** Does M1 define only the sliding product, or also the family and model seams for other products?
- **Options.** (a) Sliding only, with `ProductFamilyId = 'sliding'` and the model list of one. (b) Six families and their configuration unions now (proposal §4.2). (c) Seams with a `family` field only.
- **Recommendation.** (a). The assignment forbids new families in M1, and no door or multi-panel geometry exists to validate the shapes. (c) is kept implicitly: the `family` field already exists.
- **Status.** Recommend — approval required. **Milestone:** M1, M7.

### AD-02 Identifier format
- **Question.** Plain kebab-case, or namespaced ids?
- **Options.** (a) `anthracite`, `double-glazing`. (b) `finish.anthracite`, `glass.double-glazing` (proposal).
- **Recommendation.** (a). Matches the companion examples and the sample JSON, and the ids also appear in future serialised files (M5), where short ids are easier to audit. Namespaces add nothing for a closed union.
- **Status.** Recommend — approval required. **Milestone:** M1, M5.

### AD-03 Option wire value stays the display label in M1
- **Question.** Should `<option value>`, `data-frame` and the component inputs switch to ids now?
- **Options.** (a) Keep labels in M1 (forced by M0 OPT-01, which asserts option values, and by the CSS attribute selectors). (b) Switch to ids now, changing the test and CSS.
- **Recommendation.** (a). (b) breaks M0 OPT-01 and touches the CSS budget, which violates A-03 and the M0 forbidden-path rules.
- **Status.** Recommend — approval required. **Milestone:** M1; switch deferred to M4/M5 (DF-03).

### AD-04 One `label` field, not `label` plus `legacyLabel`
- **Question.** Separate display text from the legacy wire value?
- **Options.** (a) One `label`, identical to the wire value in M1. (b) Two fields with the same string (proposal §4.1 `legacyLabel`).
- **Recommendation.** (a). Two fields holding identical strings invite silent divergence, which is the risk they were meant to prevent. Revisit when the wire value changes (DF-03).
- **Status.** Recommend — approval required. **Milestone:** M1, M4.

### AD-05 Unknown-identifier behaviour
- **Question.** How do lookups handle unknown input?
- **Options.** (a) Return the default with a typed warning; never throw; never log. (b) Throw. (c) Return `undefined`. (d) Log to console.
- **Recommendation.** (a). Today's UI silently uses the default (`applyFrameColor` 959), so the UI must not change. (b) and (c) change rendering. (d) breaks M0 U-13 (console-clean interactions).
- **Status.** Recommend — approval required. **Milestone:** M1; warnings surfaced in M2/M5 (P-4).

### AD-06 `WindowConfiguration` omits hardware, accessories and catalogue version in M1
- **Question.** Include the companion's `hardwareIds`, `accessoryIds` and `catalogueVersion` now?
- **Options.** (a) Omit all three. (b) Include empty arrays now. (c) Include the version string now.
- **Recommendation.** (a). Hardware is always on today (A-5). Selection is D-4 (M6). The catalogue version is only needed when a file is written (M5). Adding fields when a consumer exists is additive.
- **Status.** Recommend — approval required. **Milestone:** M1, M5, M6.

### AD-07 `schemaVersion: 1` is present in the type now
- **Question.** Include the field before serialisation exists?
- **Options.** (a) Include (companion §4.8). (b) Omit until M5.
- **Recommendation.** (a). It is in the approved companion shape and costs nothing. It is not validated until M5.
- **Status.** Recommend — approval required. **Milestone:** M1, M5.

### AD-08 Family and model naming
- **Question.** Which names?
- **Options.** (a) `sliding` and `sliding-two-sash-v1` (companion). (b) `sliding-window` and `prod.sliding-window-2p` (proposal).
- **Recommendation.** (a), for consistency with the approved companion documents and roadmap M1.
- **Status.** Recommend — approval required. **Milestone:** M1.

### AD-09 Directory
- **Question.** Where do the new layers live?
- **Options.** (a) `src/app/configurator/{domain,catalogue,state,validation,pricing,rendering}` (roadmap, companion). (b) `src/app/{domain,catalogue,state,preview-3d}` (proposal).
- **Recommendation.** (a). It is the approved layout, and it keeps all new P2 code under one root. The proposal's `preview-3d/` also conflicts with the M0 decision to keep `window-preview-3d/` in place (proposal §7 path note; M0 forbidden paths).
- **Status.** Recommend — approval required. **Milestone:** M1 onward.

### AD-10 Presets moved unchanged
- **Question.** Keep the preset object shapes, or re-express them as PBR specs?
- **Options.** (a) Move `FrameMaterialPreset` and `GlassMaterialPreset` as they are (12 and 7 fields). (b) Re-shape to `FrameFinishPbrSpec` and `GlassOpticalPbrSpec` (proposal §4.1).
- **Recommendation.** (a). Roadmap M1 says presets move "unchanged", and the identity test (`appliedFramePreset === preset`) and deep-equal tests are simpler with the same shape. Re-shaping is a later option if a second renderer needs it.
- **Status.** Recommend — approval required. **Milestone:** M1.

### AD-11 No swatch or edge CSS values in M1
- **Question.** Add `swatchCssHex` and `edgeCssRgba` to the finish entries?
- **Options.** (a) Omit. (b) Add, duplicating `app.css` variables.
- **Recommendation.** (a). Nothing consumes them, and duplicating CSS values creates a third copy of the colour data. Revisit with DF-03 (CSS from catalogue).
- **Status.** Recommend — approval required. **Milestone:** M1; M4+.

### AD-12 Pricing types excluded from M1
- **Question.** Include `PricingModelSpec` and pricing fields on the catalogue entry?
- **Options.** (a) Exclude until M3. (b) Include now (proposal).
- **Recommendation.** (a). P-6 and Q2 keep the placeholder formula untouched until M3. Pricing types in M1 would invite the wrong unit and rounding decisions before P-1 and P-4 are settled.
- **Status.** Recommend — approval required. **Milestone:** M3.

### AD-13 Validation: constants only in M1
- **Question.** Move clamp functions into the domain now?
- **Options.** (a) Centralise constants only (dimension defaults, min, max). Clamp logic stays in `App` and the component until M2. (b) Move `clampFinite`, `clampMm`, `clampSashOpen` and `clampUnit` now (proposal M1.2).
- **Recommendation.** (a). Two clamp implementations differ in rounding and epsilon (roadmap §6 risk; KD-4). Consolidating them is a behaviour change with its own differential tests (M2).
- **Status.** Recommend — approval required. **Milestone:** M1 (a), M2 (consolidation).

### AD-14 `ConfiguratorStore` excluded from M1
- **Question.** Introduce the store in M1?
- **Options.** (a) M2. (b) M1, with `App` delegating (proposal M1.3).
- **Recommendation.** (a). Roadmap M2 owns the store and its sash-write rules. M1 must not create a second source of state (roadmap M2 risk: duplicate state).
- **Status.** Recommend — approval required. **Milestone:** M2.

### AD-15 3D extraction excluded from M1
- **Question.** Extract the geometry cache, material registry, drag controller, lifecycle controller and builder registry now?
- **Options.** (a) M4 (roadmap), with D-8 for builders. (b) M1 (proposal M1.4).
- **Recommendation.** (a). The M0 characterisation suite covers the cache and lifecycle, but extraction is the highest-risk change in P2 (roadmap §6). It must not be bundled with the domain work.
- **Status.** Recommend — approval required. **Milestone:** M4; M7 for builders.

### AD-16 Shared test-helper consolidation deferred
- **Question.** Move helpers out of existing specs into `testing/` in M1?
- **Options.** (a) Defer to M2 or M4, with its own approval. (b) Do it in M1 (proposal M1.0).
- **Recommendation.** (a). It edits existing specs, which M0 gate 3 and the forbidden-path list prohibit for characterisation work, and M1 has no need for it. The M0 helpers already exist for new tests.
- **Status.** Recommend — approval required. **Milestone:** M2 or M4 (separate).

### AD-17 Catalogue format: typed TypeScript modules
- **Question.** Typed `.ts` modules, or JSON loaded at runtime?
- **Options.** (a) Typed TypeScript, with `Record<Id, …>` exhaustiveness. (b) JSON loaded via `HttpClient`. (c) Generated JSON compiled in.
- **Recommendation.** (a). It gives compile-time completeness, no asynchronous load, and no new dependency. P-5 (price-book delivery, M8) is a separate question for price data; it does not decide this.
- **Status.** Recommend — approval required. **Milestone:** M1; re-check at M8.

### AD-18 `readonly` typing only, no `Object.freeze`
- **Question.** Freeze the catalogue objects at runtime?
- **Options.** (a) `readonly` types only. (b) `Object.freeze` on every entry.
- **Recommendation.** (a). The archive contains no writes to preset objects (verified by search), so freezing adds nothing that a test would prove, and it can surprise future code. Revisit if a write is ever found.
- **Status.** Recommend — approval required. **Milestone:** M1.

### AD-19 Dimension `stepMm` is data only
- **Question.** Should the step be enforced or bound to the template?
- **Options.** (a) Data field only; the template keeps `step="10"` and `step="1"` literals. (b) Bind the template to the catalogue.
- **Recommendation.** (a) as the default. (b) is allowed in M1 only if the DOM snapshot (G-M1-10) is identical. Enforcement is out of scope (the browser hint is the only step behaviour today, and M0 notes no test covers it).
- **Status.** Recommend — approval required. **Milestone:** M1.

### AD-20 `App` stays label-based in M1
- **Question.** Should `App` state switch to ids now?
- **Options.** (a) Keep label state; add resolver helpers that are tested but not yet used by state. (b) Switch state to ids in M1.
- **Recommendation.** (a). Roadmap M2 owns the state change. Switching now would change the `App` signals and their tests.
- **Status.** Recommend — approval required. **Milestone:** M1 (a), M2 (b).

### AD-21 `App` public API is additive only
- **Question.** How is the option list exposed to the template?
- **Options.** (a) New readonly getters `frameOptions` and `glazingOptions`. (b) Expose `CATALOGUE` directly to the template.
- **Recommendation.** (a). It keeps the template bound to `App`, as today, and adds no public member that changes an existing one.
- **Status.** Recommend — approval required. **Milestone:** M1.

### AD-22 Option rendering with `@for` and initial selection
- **Question.** How are `<option>` elements generated, and how is the default selection guaranteed?
- **Options.** (a) `@for (option of frameOptions; track option.id)` with `[value]="option.label"`; verify the initial selection by test. (b) Keep the literal `<option>` elements and add a parity test.
- **Recommendation.** (a), with OPT-01 `selectedIndex === 0` and the snapshot gate. This is the single behavioural risk in the template (RK-02).
- **Status.** Recommend — approval required. **Milestone:** M1.

### AD-23 Boundary checks are a grep gate, not Vitest
- **Question.** How is "domain and catalogue import nothing from Angular, three or the DOM" enforced?
- **Options.** (a) Grep script in the gate list (G-M1-04). (b) A Vitest test reading source files with `fs`. (c) Lint rule.
- **Recommendation.** (a). `tsconfig.spec.json` restricts types to `vitest/globals`, so (b) needs Node typings the spec project does not declare. (c) adds a dependency (A-07).
- **Status.** Recommend — approval required. **Milestone:** M1; reused M3 (pricing gate).

### AD-24 Test placement under `src/app/configurator/**`
- **Question.** Where do the pure M1 specs live?
- **Options.** (a) Co-located under `src/app/configurator/**`, run by the ordinary suite. (b) Under `testing/`, run by a separate command like the fingerprint suite.
- **Recommendation.** (a). These are fast unit tests that should run on every change. The fingerprint suite is separate only because it is slow (M0 §5.2).
- **Status.** Recommend — approval required. **Milestone:** M1. **Consequence:** the ordinary count changes (146 → 195, if M0 executes as expected).

### AD-25 Sash naming: `front`/`rear` in the domain
- **Question.** Confirm D-6.
- **Options.** (a) Domain `front`/`rear`; renderer `back` at its boundary (companion). (b) Keep `back` everywhere (matches the 3D code today).
- **Recommendation.** (a), as the approved companion proposes. The renderer keeps `back` until M4, so no code changes now.
- **Status.** Recommend — approval required (D-6). **Milestone:** M1 (types), M4 (mapping).

### AD-26 DOM snapshot captured before any M1 edit
- **Question.** Is a DOM snapshot of the form controls a required gate?
- **Options.** (a) Required: capture from the M0 tree at S0, compare after S4. (b) Optional (roadmap says "optional but recommended").
- **Recommendation.** (a). It is the only check that covers the new `@for` markup for unintended change, and it costs one capture. The roadmap's own acceptance criterion requires the snapshot to match.
- **Status.** Recommend — approval required. **Milestone:** M1.

---

## D. Deferred decisions (not for M1)

| ID | Decision | Milestone | Default if nothing else is decided | Notes |
|---|---|---|---|---|
| DF-01 | Sash normalisation precedence and the "both changed" policy (KD-4) | M2 | Component rule is authoritative (roadmap M2) | Differential test against `syncSashOpenState` |
| DF-02 | Validation reporting versus UI clamp-on-blur | M2 | Keep today's clamp-on-blur, driven by the reported issue (companion §4.2) | Removes silent fallback (P-4) |
| DF-03 | Wire value switches to ids; CSS driven by custom properties | M4 / M5 | Labels remain | Needs CSS budget check (`app.css` 7.05 kB of 8 kB) |
| DF-04 | Single `renderSpec` input and rebuild-count strategy | M4 | Split signals or equality function (roadmap M4 risk) | R-3, R-7 |
| DF-05 | Geometry builder registry and removal of builders from the component | M7 (D-8) | Later | Only with a second model |
| DF-06 | Persistence beyond export and import | D-7, M5 | Export and import only | |
| DF-07 | User-selectable hardware and accessories; compatibility rules | D-4, D-5, M6 | Data model later; UI later; no invented rules | Manufacturer data required |
| DF-08 | Rounding policy (half-up per line) and one-cent changes | P-4, M3 | Line-level half-up, approval recorded | Customer-visible |
| DF-09 | Unit of the `0.015` coefficient (per mm² or per m²) | P-1 / §11.3, before M3 | Per mm², the only reading the code supports | **Highest-impact open question** (roadmap §5). If per m², the current display is wrong by 10⁶ |
| DF-10 | Sanity ceiling for totals | P-2, M3 | Configurable; value from the owner | |
| DF-11 | Market, currency, tax | P-3, M3 | `XXX` until confirmed | |
| DF-12 | Price-book delivery (bundled JSON, runtime, backend) | P-5, M8 | Bundled JSON for P2 | Supports AD-17 |
| DF-13 | Retirement of legacy labels as keys | M4 / M5 | Labels remain until the wire switch (DF-03) | |
| DF-14 | End-to-end test framework | D-10, M9 | Decide then; none installed | |
| DF-15 | Adjustments and discounts | P-7 | Not in P2 | |

---

## E. Open technical risks

Full M1 risk table: spec §10 (RK-01 to RK-13). The items below are *decision-level* risks not already in the spec.

| ID | Risk | Owner | Mitigation / next step |
|---|---|---|---|
| OR-01 | Earlier documents are used for anchors and cite the wrong baseline | Project owner | Retire `933ea26` references in roadmap, companion and pricing documents, or mark them superseded. Spec §2.10 lists the corrections |
| OR-02 | The companion's `WindowConfiguration` (§4.8) differs from the M1 type (AD-06) | Architecture | Record the M1 subset as the start of M2; companion updated when M2 lands |
| OR-03 | `tsconfig.spec.json` compile of new specs is not yet exercised on this tree | Implementer | G-M1-06 runs both tsconfigs; no config change permitted |
| OR-04 | Angular `@for` with `[value]` on `<select>` may not select the default option | Implementer | AD-22; OPT-01; snapshot |
| OR-05 | The M0 suite counts are not yet executed | Implementer / QA | §8.6 is an estimate; record executed counts before M1 starts (P-3) |
| OR-06 | Approval status of D-x and P-x is not evidenced | Project owner | Confirm or re-decide the items in §C and §D that depend on them |
| OR-07 | The roadmap, companion and pricing documents list `tsconfig.*.json`, `package-lock.json` and `public/` as missing; the archive contains them | QA | Freebuff to confirm the archive matches the worktree (M0 gate 1, spec §2.10) |

---

## F. Pending inputs

| # | Input | Needed by | Status |
|---|---|---|---|
| I-01 | M0 final commit hash and branch | M1 S0 | [PENDING] |
| I-02 | Executed M0 counts (ordinary 146 expected; fingerprint 3) and runtimes | §8.6 | [PENDING] |
| I-03 | Freebuff M0 verdict and blocking findings | M1 P-5 | [PENDING] |
| I-04 | M0 build sizes and warnings | G-M1-08 | [PENDING] |
| I-05 | Owner decisions on AD-01 to AD-26 | M1 P-7 | [DECISION] |
| I-06 | Owner confirmation of DF-09 (unit of `0.015`) | Before M3 | [PENDING] |
| I-07 | DOM snapshot from the M0 tree | M1 S0 | Created by the implementer |
| I-08 | Confirmation that the Windows worktree matches the archive (branch, HEAD, no tracked changes) | M1 S0 | [PENDING]. This author has no access to the worktrees |

---

## G. Alternatives summary (for review)

| Topic | Chosen | Rejected alternative | Principal reason |
|---|---|---|---|
| Scope | Sliding only | Six families now | Assignment; no geometry basis |
| IDs | Plain kebab-case | Namespaced | Companion examples; short ids in files |
| Wire value | Labels | Ids | M0 OPT-01 and CSS |
| Lookup failure | Default plus warning | Throw / log | No UI change; U-13 |
| Presets | Moved unchanged | PBR re-shape | Roadmap; identity tests |
| Pricing in M1 | Excluded | Included | P-1, P-4 unresolved; Q2 |
| Clamp in M1 | Constants only | Full consolidation | KD-4; behaviour change |
| Store in M1 | Excluded | Included | Roadmap M2 |
| 3D extraction in M1 | Excluded | Included | Highest risk; roadmap M4 |
| Helper consolidation | Deferred | In M1 | Would edit existing specs |
| Catalogue format | Typed TS | JSON at runtime | Exhaustiveness; no async load |
| Freeze | Types only | `Object.freeze` | No writes exist; no test would prove value |
| Boundary check | Grep gate | Vitest with `fs` | Spec type setup |
| Test placement | `src/app/configurator/**` | `testing/` | Fast tests belong in ordinary suite |
