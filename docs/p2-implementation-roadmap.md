# P2 Implementation Roadmap

**Project:** WindowCraft 3D Configurator
**Branch (requested):** `feature/p2-architecture`
**Baseline (requested):** `933ea26`
**Status:** Planning document. No source code has been changed.
**Companion documents:**
- `p2-product-configuration-architecture.md` (domain, validation, state, rendering contract)
- `p2-pricing-engine-architecture.md` (pricing engine, rounding, price books)

## 0. Labels and guardrails

- **[EXISTING]** Verified in the supplied source.
- **[PROPOSED]** Recommended.
- **[ASSUMPTION]** Not verified.
- **[DECISION]** Needs your approval. Decision IDs refer to the two companion documents (D-x for configuration, P-x for pricing).

### Guardrails for every milestone

1. **No milestone merges unless `npm test` and `npm run build` pass**, on the milestone branch, from a clean install (`npm ci`).
2. **Behaviour-preserving by default.** A milestone that is not explicitly user-visible must leave every visible value, label, and control unchanged.
3. **Protected behaviour is listed once** in §2 and must not regress. Any change to it is a separate, reviewed milestone.
4. **Test migrations are visible.** If an existing spec must change, the change is listed in the milestone's acceptance criteria and reviewed as a deliberate change, not a silent update.
5. **No new dependencies** unless a milestone explicitly approves one.
6. **Pricing and validation stay free of Three.js** (checked by an import test from M3 onward).

---

## 1. Milestone summary

| ID | Milestone | User-visible change | Depends on | Complexity |
|---|---|---|---|---|
| M0 | Baseline verification and characterisation tests | None | — | S |
| M1 | Domain types and catalogue extraction | None | M0 | M |
| M2 | Configuration store, validation, sash normalisation | None | M1 | L |
| M3 | Pricing engine with placeholder book and breakdown | Breakdown panel; one-cent change only if P-4 approved | M2 | M |
| M4 | Render specification and component input contract | None | M2 | M–L |
| M5 | Serialisation, export and import | Export/import controls | M2 | M |
| M6 | Hardware and accessories | Selectable hardware and accessories (if D-4 approved) | M3, M4 | M–L |
| M7 | Second product model (proof of extensibility) | Model selector | M4, M6, D-1 | XL |
| M8 | Manufacturer price books | Real prices and "Quotation" wording | M3, real data | M |
| M9 | Hardening, performance and release | None | all | M |

---

## 2. Protected behaviour (regression surface)

The source does not contain P1.6 or P1.7 documentation, so the regression surface is taken from the existing specs and code. Each item names the test or symbol that protects it.

| # | Behaviour | Protected by |
|---|---|---|
| R-1 | Default estimate `18000.00` for 1200 × 1000 mm | `app.spec.ts` line 221 (formula check) |
| R-2 | Two-way sash binding and 2D/3D sync | `app.spec.ts` lines 104 (`should synchronize…`) and 249 (`synchronizes sash sliders…`) |
| R-3 | Front and rear sashes move independently on their groups with all hardware attached and zero geometry rebuilds | `window-preview-3d.component.spec.ts` line 1915 |
| R-4 | Sash openings preserved across width resizes; sashes stay inside jamb bounds | Component spec line 2103 |
| R-5 | Pointer drag locks OrbitControls and restores them on cancel | Component spec line 2156 |
| R-6 | Geometry cache: six slots, 32 unique geometries, bounded across toggles | Component spec lines 1398 and 1590 |
| R-7 | Dimension change rebuilds only affected geometry; reuses buckets; disposes replaced geometry once | Component spec line 1311 |
| R-8 | Context loss and restore without duplicate listeners or leaked environment targets | Component spec line 2264 |
| R-9 | Full disposal on destroy | Component spec line 2316 |
| R-10 | Render pauses when hidden or off-screen; resumes when visible | Component spec lines 1055 and 1107 |
| R-11 | WebGL unavailable → fallback copy, configuration unaffected | Component spec lines 333 and 355 |
| R-12 | Camera framing preserves custom zoom on ordinary resize | Component spec lines 954 and 991 |
| R-13 | Only one animation loop; no duplicate render calls | Component spec lines 875 and 1197 |
| R-14 | Non-default initial inputs applied once at initialisation | Component spec line 848 |
| R-15 | Frame and glass presets applied on change | Source: `applyFrameColor` (line 934), `applyGlassType` (line 961) |

**[EXISTING] Note.** The specs run in the Vitest environment with an injected fake renderer (`WEBGL_RENDERER_FACTORY`, `SCENE_ENVIRONMENT_FACTORY`). They do not test visual output. Visual regression is not covered (see M9).

---

## 3. Milestones

### M0 — Baseline verification and characterisation tests

**Objective.** Establish a known-good baseline and fill the gaps in regression coverage for behaviour that P2 will touch, before any refactoring.

**Features.** None visible to users.

**Files or modules likely to change.**
- `src/app/app.spec.ts` (add characterisation cases only)
- `src/app/window-preview-3d/window-preview-3d.component.spec.ts` (add characterisation cases only)
- Possibly a note in the README for the commands used

**Dependencies.** None.

**Acceptance criteria.**
- On the baseline commit `933ea26`, `npm ci`, `npm test`, `npm run build` run and their results are recorded.
- The results are recorded in a baseline note in the PR description or a docs file; any pre-existing failure is listed.
- Characterisation tests exist for:
  - the sash precedence rule, all combinations on a grid of `{0, 0.25, 0.5, 0.75, 1}` for each sash, both "one changed" and "both changed" cases (current component behaviour, companion §1.6);
  - the frame and glass fallback for unknown options (current behaviour: silent default, `applyFrameColor` line 227);
  - the placeholder display for a set of sizes including 301 × 301, recording today's `toFixed(2)` output (1359.01) as the current value to be changed only in M3 under P-4.

**Testing requirements.** Vitest only. No production source edits.

**Risks.**
- Baseline already failing or flaky (WebGL fakes, timing). Mitigation: record and quarantine with an owner, do not fix silently.
- `tsconfig.spec.json` is not in the ZIP, so the spec compiler settings are unverified. Mitigation: confirm locally before M1.

**Estimated complexity.** S.

---

### M1 — Domain types and catalogue extraction

**Objective.** Create one source of truth for option ids, labels, render presets, and dimension limits. No behaviour change.

**Features.**
- Domain types: `WindowConfiguration`, `ProductModelDefinition`, `DimensionLimits`, option definition types (companion §4).
- Catalogue for `sliding-two-sash-v1`: five frame finishes and four glazing types, with stable ids and the existing labels.
- Render presets moved, unchanged, into the catalogue.
- `App` and the component read dimension limits from the catalogue.
- Template option lists rendered from the catalogue (`@for`), keeping the same order and labels.
- Unknown ids produce a returned warning in the catalogue lookup helper, but rendering uses the same default as today.

**Files or modules likely to change.**
- New: `src/app/configurator/domain/*.ts`, `src/app/configurator/catalogue/*.ts`
- Modified: `src/app/app.ts` (lines 4–9 constants), `src/app/app.html` (lines 48–49, 68–69 attributes; 87–91 and 103–106 option lists), `src/app/window-preview-3d/window-preview-3d.component.ts` (lines 86–89 constants; `FRAME_PRESETS` lines 206–293; `GLASS_PRESETS` lines 294–344 move to catalogue)

**Dependencies.** M0.

**Acceptance criteria.**
- Every visible label, option order, default value, and min/max attribute is unchanged. A snapshot of the rendered DOM for the form controls matches the pre-change snapshot.
- All preset values are equal before and after (deep-equal test on the catalogue against a copy of the original constants).
- Catalogue integrity: ids unique; each frame finish has a render preset; each glazing type has a render preset; labels non-empty.
- Dimension limits are read from one place. The component's duplicate constants are removed.
- R-14 and R-15 pass unchanged.

**Testing requirements.**
- New catalogue unit tests (pure).
- Existing specs unchanged. Any necessary change is listed in the PR.
- DOM snapshot test for the configurator form (optional but recommended).

**Risks.**
- Label and id mismatch silently breaking the 3D preview. Mitigation: integrity test, and the id-to-preset map is a single lookup.
- Changing `@for` ordering or track expressions causing focus loss in the range sliders. Mitigation: use stable `track` keys (ids) and check that focus is retained.
- Moving the presets changes object identity; the component's `appliedFramePreset === preset` check (lines 228, 255) depends on identity. Mitigation: keep one object per preset in the catalogue, and test that re-selecting the same finish returns `false` (no re-apply).

**Estimated complexity.** M.

---

### M2 — Configuration store, validation, and sash normalisation

**Objective.** Make `WindowConfiguration` the single state object. Move validation and sash normalisation into pure functions. `App` becomes a thin facade.

**Features.**
- `ConfiguratorStore` (Angular service, signals; companion §5.2).
- `validateConfiguration` returning `ValidationIssue`s (companion §4.7).
- `resolveSashOpenRatios` ported from `WindowPreview3dComponent.syncSashOpenState` (lines 1977–2017), with its precedence rule preserved.
- The UI keeps raw typed text in the component layer (`_widthInput`, `_heightInput` semantics).
- Clamp-on-blur behaviour preserved, now driven by the reported issue.
- `App` keeps its public getters and setters so `app.spec.ts` needs no change.

**Files or modules likely to change.**
- New: `src/app/configurator/state/*.ts`, `src/app/configurator/validation/*.ts`, `src/app/configurator/domain/sash.ts`
- Modified: `src/app/app.ts` (validation and clamp helpers at lines 151–180 delegated, then removed once tests pass)
- Unchanged in M2: `window-preview-3d.component.ts` sash logic (the component keeps its own applied-state logic until M4; the shared function is verified against it by test).

**Dependencies.** M1.

**Acceptance criteria.**
- `app.spec.ts` passes unchanged.
- R-2, R-3, R-4, R-5 pass unchanged.
- Differential test: for a grid of inputs, `resolveSashOpenRatios` equals the component's `syncSashOpenState` result. The component's logic is called through a test harness until the component adopts the shared function in M4.
- Property test: for any inputs, `front + rear <= 1` and both in `[0, 1]`; non-finite inputs become `0`.
- Typing `5000` into width and blurring shows `4000`, as today; typing an empty string shows the default, as today.
- No signal write loops: the store and component do not write each other's signals in a cycle (checked by existing component specs and a new test for `App` initialisation).

**Testing requirements.** Table-driven unit tests for `resolveSashOpenRatios` and validation; differential tests; existing suite.

**Risks.**
- **Subtle divergence in the "both changed" case.** `App.clampSashOpen` clamps each sash sequentially; the component keeps front and clamps rear. Mitigation: the component's rule is authoritative (it governs the 3D drag path); the differential test defines the expected result.
- **Effect and `untracked` interaction.** The component writes `model()` values inside `syncSashOpenState` under `untracked`. A store that also writes these values could create a loop. Mitigation: store writes only from user actions, not from effects.
- **Duplicate state during migration.** Two sources of sash truth for a period. Mitigation: M2 keeps `App`'s signals as the only writable source and adds the store as a delegate.

**Estimated complexity.** L. This is the most sensitive milestone because it touches sash semantics, which the P1.7 drag behaviour relies on.

---

### M3 — Pricing engine with placeholder book and breakdown

**Objective.** Move price calculation into the pure pricing engine. Reproduce the current displayed value. Add the breakdown panel.

**Features.**
- `priceConfiguration` and the rule kinds from the pricing document (§4.2). Only `area` is wired in this milestone.
- `placeholder-v0` price book (companion pricing §8.3).
- Result type `PricingResult` with `priced` and `unpriced` variants.
- Breakdown panel showing one line for the placeholder area rule, with the "Placeholder estimate, not a quotation" wording (pricing §7.3).
- Rounding policy per P-4. If P-4 is not approved, the engine uses today's `toFixed(2)` semantics for the displayed value and the milestone is blocked on the decision for the rounding change only.

**Files or modules likely to change.**
- New: `src/app/configurator/pricing/*.ts`
- Modified: `src/app/app.ts` (`get estimatedPrice` at lines 96–98 delegates to the store's pricing result; kept as a getter for `app.spec.ts`)
- Modified: `src/app/app.html` (price panel lines 211–222 gains a breakdown; the existing `quote__number` element stays so the existing selector and test still work)
- Modified: `src/app/app.spec.ts` line 221 only if its expected string format changes (it should not, for the default case)

**Dependencies.** M2.

**Acceptance criteria.**
- Default configuration displays `18000.00` (R-1).
- The breakdown lines sum exactly to the total in every test case.
- An invalid configuration shows no number and lists the issue.
- Every difference from the M0 recorded values is a documented tie case from pricing §6.4, and P-4 has been approved. Any other difference fails the milestone.
- The pricing module imports nothing from `three`, `@angular/*`, or `window-preview-3d` (test that scans the module's import list).

**Testing requirements.**
- Unit tests with decimal fixtures.
- Exhaustive test over the full dimension range comparing the engine's output with an independent BigInt implementation of half-up rounding, and listing any differences from `toFixed(2)`.
- Breakdown table test (accessibility: table or description list structure).
- Live-region test: total is announced via the existing `aria-live` element.

**Risks.**
- **Customer-visible change.** One-cent differences for tie sizes. Mitigation: release note, approval under P-4, and the M0 characterisation values as the reference.
- **Wrong unit assumption (pricing §11.3, item 2).** If the 0.015 coefficient is per m², the number is wrong by a factor of one million. Mitigation: confirm before M3; this is the highest-impact open question in P2.
- **Currency label `XXX`** may look odd to users. Mitigation: placeholder wording and the decision in P-3.

**Estimated complexity.** M.

---

### M4 — Render specification and component input contract

**Objective.** The 3D component consumes one `WindowRenderSpec` instead of four separate inputs, and adopts the shared sash function.

**Features.**
- `toRenderSpec(config)` pure adapter (companion §7.1).
- Component input `renderSpec` replaces `width`, `height`, `frameColor`, `glassType` inputs. The old inputs are kept as deprecated shims for this milestone only.
- Component sash logic calls `resolveSashOpenRatios` (companion §4.5) instead of its own copy.
- Naming map `front`/`rear` → `front`/`back` at the boundary.

**Files or modules likely to change.**
- New: `src/app/configurator/rendering/*.ts`
- Modified: `src/app/window-preview-3d/window-preview-3d.component.ts` (inputs at lines 437–440; constructor effects at lines 713–776; `syncSashOpenState` at lines 1977–2017)
- Modified: `src/app/app.html` (lines 199–209 binding)
- Tests: `window-preview-3d.component.spec.ts` uses `setInput('width', …)` and similar in many tests. Migrating these is a deliberate test change; list each migrated test in the PR.

**Dependencies.** M2 (shared sash function). M1 (ids and presets).

**Acceptance criteria.**
- All R-items pass. R-3 specifically asserts zero geometry rebuilds on sash movement.
- Changing only sash ratios does not change the identity of the render spec's dimension fields, so the width and height effect does not re-run. Test: count rebuilds on sash movement = 0.
- Old and new input paths produce the same scene state for the same inputs (differential test during the shim period).
- Shims removed at the end of the milestone, or explicitly carried to M5 with a dated note.

**Testing requirements.** Component spec migration; adapter unit tests; differential test; rebuild counter test.

**Risks.**
- **Extra geometry rebuilds.** If `renderSpec` is a single computed object, every sash movement produces a new object, which can trigger the width and height effect (lines 713–740). This is the main technical risk in P2. Mitigation: split into sub-signals, or use a `computed` with an equality function on the dimension fields, and test rebuild counts (R-3, R-7).
- **Input timing.** Changing from separate inputs to one input can alter effect order and the first-render path (R-14). Mitigation: R-14 test first.

**Estimated complexity.** M–L.

---

### M5 — Serialisation, export and import

**Objective.** A versioned, validated configuration can be exported and restored, with a report of anything that changed.

**Features.**
- Export of `WindowConfiguration` as JSON, with `schemaVersion` and `catalogueVersion` (companion §6.1).
- Import with validation and a `RestoreResult` listing every replaced id and clamped value (companion §6.2).
- Export and import controls in the form. Persistence beyond export/import is not in this milestone (D-7).
- Malformed input is rejected with no change to current state.

**Files or modules likely to change.**
- New: `src/app/configurator/serialization/*.ts`
- Modified: `src/app/app.ts` (import and export methods), `src/app/app.html` (new controls in the form panel)

**Dependencies.** M2. Price is not stored; it is recomputed from the configuration on restore.

**Acceptance criteria.**
- Round-trip: export then import gives an identical configuration for every valid configuration in a generated set.
- Unknown `frameFinishId` or `glazingId` is replaced with the default and reported; no silent fallback.
- Out-of-range dimensions are reported and clamped using the same rules as UI input.
- Malformed JSON, wrong types, or a `schemaVersion` not known to the app are rejected without changing current state.
- The parser never evaluates content. Input over an agreed size limit (for example 64 KB) is rejected.
- A golden JSON fixture is committed and tested, so an accidental format change fails the build.

**Testing requirements.** Round-trip property tests; golden fixture; malformed-input tests; size-limit test.

**Risks.**
- Users sharing files after catalogue changes. Mitigation: `catalogueVersion` is recorded, and the restore report makes replacements visible.
- Scope creep into persistence. Mitigation: D-7 decision recorded before starting.

**Estimated complexity.** M.

---

### M6 — Hardware and accessories

**Objective.** Hardware and accessories are catalogue-driven, priced, and (where relevant) visible in 3D.

**Features.**
- Catalogue entries for hardware (handle, lock) and accessories, following companion §4.6.
- Hardware visibility in the render spec (`hardwareVisible`), with the default matching today's always-on handle and lock.
- Accessories with `affectsGeometry: false` only in this milestone. Accessories that change geometry are out of scope.
- Price rules for hardware (`perUnit`) and accessories (`perUnit` or `flat`) in the price book.
- Compatibility rules where the manufacturer supplies them. None are invented.

**Files or modules likely to change.**
- Modified: catalogue data; pricing rules; `src/app/configurator/rendering/*.ts` (hardware visibility)
- Modified: `window-preview-3d.component.ts` — `buildSlidingSash` (line 1688), `buildHandle` (line 1791), `buildLockMechanism` (line 1837) — to honour visibility flags
- Modified: `src/app/app.html` (selection controls, only if D-4 approved)

**Dependencies.** M3 (pricing), M4 (render spec carries visibility).

**Acceptance criteria.**
- Default configuration renders identically to today (handle and lock present).
- Hiding the handle removes only handle meshes; geometry caches for width and height are unchanged (count test equivalent to R-6).
- Each hardware or accessory selection produces a priced line, or an `unpriced` result if no rule exists.
- Hardware toggles do not add or remove sash groups.

**Testing requirements.** Component tests for visibility; mesh count tests; geometry cache count tests (R-6 pattern); pricing tests for each new rule kind.

**Risks.**
- **Instanced mesh and disposal.** Toggling visibility by rebuilding the assembly would re-create instanced meshes and cause churn. Mitigation: toggle `visible` on existing groups where possible; if rebuilding is needed, reuse the disposal path already tested (R-9).
- **Missing compatibility data.** Without manufacturer rules, some combinations will be allowed that should not be. Mitigation: D-4 and the supplier data decision; document the gap.

**Estimated complexity.** M–L.

---

### M7 — Second product model (proof of extensibility)

**Objective.** Show that a second product model can be added without changing shared code paths. This is the real test of the architecture.

**Features.**
- A second `ProductModelDefinition` in the catalogue, with its own limits, options, rules, and sash definitions.
- A model selector in the UI.
- A geometry builder registered per model id.

**Important.** The source contains no geometry for any other product. The 2D schematic shows a fixed panel (`app.html` line 184), but that is CSS only. A fixed or other model needs new geometry design, which is a product and engineering decision (D-1).

**Files or modules likely to change.**
- New: `src/app/window-preview-3d/models/<model-id>/*.ts` (geometry builder for the new model), catalogue entries, rule sets.
- Modified: `window-preview-3d.component.ts` — builder dispatch by `productModelId` (currently `rebuildWindowGeometry` at lines 989–1121 is the only builder path).
- Modified: `src/app/app.html` (model selector).

**Dependencies.** M4, M6, and D-1.

**Acceptance criteria.**
- Switching models re-validates, re-prices, and re-renders the configuration.
- No `if (model === …)` branches in validation, pricing, or serialisation code. Model-specific behaviour is in data or in the registered builder.
- R-items for the sliding model still pass.
- The new model's rules are covered by tests of the same shape as the sliding model's.

**Testing requirements.** Model-agnostic tests run for every model in the catalogue; geometry tests for the new builder following R-6 and R-9 patterns.

**Risks.**
- Scope. Geometry is the largest cost. Mitigation: decide D-1 first and time-box.
- Leakage of sliding-specific assumptions into shared code (for example sash count of two). Mitigation: a review checklist and a test that models can have one sash.

**Estimated complexity.** XL. Recommended only after M6 and only if D-1 is approved.

---

### M8 — Manufacturer price books

**Objective.** Load real, attributed, versioned price books. Show "Quotation" wording only for manufacturer books.

**Features.**
- Price book validation (pricing §5.2) and loader.
- Book selection by a context value supplied from outside the engine.
- Quote records that store the book version used.
- Governance steps in pricing §9.3.

**Files or modules likely to change.**
- New: `src/app/configurator/pricing/books/*` (data), loader and validator tests.
- Modified: `src/app/app.ts` or the store (book selection), `src/app/app.html` (wording based on `status`).

**Dependencies.** M3, and real price data from the manufacturer (not in the source).

**Acceptance criteria.**
- A book missing a rule for any selectable option yields `unpriced`, never zero.
- A book with unknown rule kinds or duplicated rule ids is rejected at load.
- The UI never says "Quotation" for a placeholder or draft book.
- Quote records include the book id, version, and source reference.

**Testing requirements.** Validator tests with invalid books; loader tests; a fixture book built from clearly-marked test values (not real prices).

**Risks.**
- The data does not exist yet. This milestone may be blocked by the business, not by engineering.
- Price book drift from catalogue drift. Mitigation: `catalogueVersion` check at load.

**Estimated complexity.** M (engineering). Effort depends on supplier data quality.

---

### M9 — Hardening, performance, and release

**Objective.** Confirm that P2 is production-ready as a whole.

**Features.**
- Performance check of the initial bundle and the first render, against the budgets already in `angular.json` (initial 500 kB warning, 1 MB error; component style 4 kB warning, 8 kB error).
- Accessibility review of new controls: labels, live regions, keyboard operation, contrast.
- Browser coverage decision. No e2e framework is installed (`README.md` says so); a choice is needed (D-10 proposed below).
- Documentation updates to the README and the architecture documents, reflecting the final state.
- Visual regression baseline for the 3D preview, if the team wants one.

**Files or modules likely to change.** `angular.json` budgets (only if approved), README, docs, new test files for accessibility.

**Dependencies.** All milestones.

**Acceptance criteria.**
- Build within budgets; if a budget is changed, the change is approved and recorded.
- No critical accessibility issue in the configurator form, price breakdown, or export/import controls.
- Documentation matches the code: every ID and file cited in the architecture documents exists.

**Testing requirements.** Build size check, accessibility automated scan (if approved), manual keyboard pass, documentation link check.

**Risks.** Late discovery of rendering issues on low-end devices. Mitigation: a manual test on a representative device list agreed in advance.

**Estimated complexity.** M.

---

## 4. Recommended sequence and rationale

```
M0 → M1 → M2 → M3 ─┬─→ M5
                   │
          M2 → M4 ─┴─→ M6 → M7
                          ↘
              M3 ─────────→ M8   (blocked on supplier data)
                              all → M9
```

Why this order:

1. **M0 first.** Refactoring without a verified baseline and characterisation tests would make regressions impossible to attribute.
2. **M1 before M2.** Moving data is the lowest-risk change and gives M2 stable ids to validate against.
3. **M2 before M3.** Pricing needs a validated configuration; validation needs the store.
4. **M3 before M4.** Pricing is user-visible and carries the rounding decision. Keeping it early and separate from the geometry refactor isolates its risk. M4 is the most technically risky change for rendering and should not be mixed with a customer-visible change.
5. **M4 after M2.** The render adapter needs the shared sash function, and the component cannot adopt it until M2 has proven it.
6. **M5 can run in parallel with M4** once M2 is merged, since it touches only the store and form.
7. **M6 after M3 and M4.** It needs pricing rules and render visibility.
8. **M7 last among the model work.** It is the most expensive, and it should not start until the abstractions have been used by two milestones (M4 and M6).
9. **M8 is blocked by data**, not engineering. It can be done at any point after M3 once data exists.

**Parallelism.** After M2, M3 and M4 can be developed on separate branches. Merge M3 first, because it carries the only customer-visible change.

---

## 5. Decisions required before starting

| ID | Question | Needed by | Recommendation |
|---|---|---|---|
| D-1 | Does P2 include a second product family or model? | Before M7 (design seams now) | Sliding only in P2; seams in M1–M4 |
| D-2 | Source of real dimension limits and rules | Before M2 acceptance (current values preserved until then) | Obtain from manufacturer |
| D-3 | Keep the 2D CSS schematic; align it with 3D? | Before M4 | Keep; align labels only |
| D-4 | User-selectable hardware and accessories in P2? | Before M6 | Data model now; UI later |
| D-5 | Glazing specifications needed, and from where? | Before M6 | Optional fields; no invented values |
| D-6 | `front`/`rear` naming in domain | Before M2 | Approve as proposed |
| D-7 | Persistence method | Before M5 | Export/import only |
| D-8 | Move geometry builders out of the component | Before M7 | Later |
| D-9 | Provide P1.6 and P1.7 documentation and history | Before M0 | Yes |
| D-10 | End-to-end test framework for M9 | Before M9 | Decide then; none installed today |
| P-1 | Width and height pricing basis | Before M3 | Area for M3 |
| P-2 | Sanity ceiling for totals | Before M3 | Configurable; value from you |
| P-3 | Market, currency and tax | Before M3 | `XXX` placeholder until confirmed |
| P-4 | Rounding policy and approval of one-cent changes | Before M3 | Line-level half-up |
| P-5 | Price book delivery method | Before M8 | Bundled JSON |
| P-6 | Preserve placeholder rounding until M3 | Before M1 | Yes |
| P-7 | Adjustments in scope | Before M8 | No |

**Highest-impact open question.** P-1 and the unit of the 0.015 coefficient (pricing document §11.3, item 2). If the coefficient is per m² rather than per mm², the current displayed value is wrong by a factor of one million. This must be confirmed before M3 changes anything visible.

---

## 6. Risk register (summary)

| Risk | Milestone | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| Sash semantics diverge between App and component | M2 | Medium | High (drag behaviour) | Differential tests; component is authoritative |
| Extra geometry rebuilds from a combined render spec | M4 | Medium | High (performance, R-3, R-7) | Split signals or equality function; rebuild counter tests |
| Customer sees changed cent value | M3 | Certain for tie sizes if P-4 approved | Medium | Release note; approval; characterisation values |
| Wrong unit in pricing formula | M3 | Unknown | Very high | Confirm before M3 |
| Silent option fallback hides a bad id | M1, M5 | Medium | Medium | Warnings in lookup; restore report |
| Hardware toggles churn instanced meshes | M6 | Medium | Medium | Visibility toggles; disposal tests (R-9) |
| Second model leaks sliding assumptions | M7 | High | High | Model-agnostic test suite; review checklist |
| Price book data not available | M8 | High | Blocking | Engineering proceeds on placeholder; data owner named |
| Baseline P1.6/P1.7 regressions unknown | M0 | Unknown | High | D-9 documentation; characterisation tests |

---

## 7. Out of scope for P2

- Backend, accounts, or saved quotes on a server
- Tax, delivery, or installation pricing
- Discounts and promotions UI
- Visual regression infrastructure (unless approved in M9)
- Real glazing, structural, or certification data
- Any change to the existing sash drag or geometry-caching algorithms, other than the shared normalisation in M2 and M4

---

## 8. Missing project information

1. P1.6 and P1.7 documentation and commit history (D-9).
2. `tsconfig.app.json` and `tsconfig.spec.json`. Compiler and test include settings are unverified.
3. `package-lock.json`. Dependency versions beyond the ranges in `package.json` are unverified.
4. The `public/` folder referenced in `angular.json`.
5. Git metadata: branch and baseline commit could not be verified (the ZIP is not a git repository).
6. Test and build results. Nothing was run; no dependencies were installed.
7. Supplier price data, dimension limits, glazing and hardware specifications, compatibility rules, and any product standards.
8. Market, currency and tax context.
