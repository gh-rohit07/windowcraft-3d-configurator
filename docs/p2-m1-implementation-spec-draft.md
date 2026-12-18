# P2 M1 — Product Domain Types and Catalogue: Implementation Specification (DRAFT)

- **Document status:** DRAFT architecture specification. **M1 implementation is not authorised.** Remains a draft until the final M0 commit, executed M0 counts and independent Freebuff M0 acceptance are available.
- **Date:** 2026-12-13
- **Baseline:** `475951beb55ea1842b17a15744cc69577d7bbc7d` (*Complete P1.7.1 sash interaction and accessibility fixes*). The baseline is supplied as a source archive without `.git`, so the commit hash is taken from the M0 specification and is **not verified from the archive**.
- **Prerequisite:** M0 (characterisation tests, Revision 6) must be implemented, verified, accepted and committed (after owner authorisation, M0 Q5) before any M1 code change.
- **Companion files:** `p2-m1-architecture-decision-register.md` (decisions, conflicts and deferred items).
- **Inputs read in full:** `p2-m1-technical-design-proposal.md` (Antigravity proposal), `p2-implementation-roadmap.md`, `p2-product-configuration-architecture.md`, `p2-pricing-engine-architecture.md`, `p2-m0-implementation-spec-rev6.md`, the assignment brief, and the baseline archive `windowcraft-p2-baseline-475951b.zip`.

---

## 0. Evidence, labels and limits

| Label | Meaning |
|---|---|
| **[EXISTING]** | Verified by static reading of the supplied 475951b archive in this session. File and line cited. |
| **[EXT-REPORTED]** | Stated in M0 Rev 6 as an external execution result. **Not reproduced here.** |
| **[PROPOSED]** | Recommended by this draft. |
| **[DECISION]** | Needs project-owner approval. Full alternatives are in the decision register (AD-xx). |
| **[PENDING]** | Input that does not exist yet. Not invented. |

**What this draft did and did not do.** I read the supplied documents and the archive. I did **not** run `npm`, Vitest, the Angular build or any test. I did **not** access the Windows worktrees. Line numbers below were checked against the archive, not against any other snapshot.

---

## 1. Summary of how the inputs were evaluated

1. **Governing scope.** The approved P2 architecture (companion documents) and the roadmap's M1 definition ("Domain types and catalogue extraction; no user-visible change") govern. The assignment forbids combining M1 with later milestones.
2. **Antigravity proposal (`p2-m1-technical-design-proposal.md`).** Accepted in principle for: a pure domain, a typed catalogue, label-independent identifiers, moving the existing presets unchanged, a legacy-label bridge, and centralising the duplicated dimension constants. **Not accepted** for M1: its M1.0–M1.5 sequence (helper consolidation, pricing, validation, store, 3D extraction, and catalogue-driven options in one sequence), its pricing, constraint, hardware, accessory and six-family types, its namespaced identifiers (`finish.`, `glass.`, `prod.`), its `src/app/domain/` layout, and its re-shaped PBR preset type. Each is recorded in the register (section C of that file).
3. **Source audit.** Several line citations in the earlier documents do not match the archive (§2.10). They must not be used as implementation anchors.
4. **Test counts.** M1 adds **19 declarations and 49 executed cases** to the ordinary suite (§8). This is an estimate. It will be confirmed only by execution.

---

## 2. Existing configuration inventory (Task 1)

### 2.1 Configuration fields and defaults [EXISTING]

`App` (`src/app/app.ts`) owns eight private signals (lines 19–26). Default values come from module constants (lines 4–9) and literals (lines 23–24).

| Signal (line) | Public member | Type | Default | Meaning |
|---|---|---|---|---|
| `_width` (19) | `width` (28–35) | number | `DEFAULT_WIDTH_MM` = 1200 | Validated width, mm |
| `_height` (20) | `height` (37–44) | number | `DEFAULT_HEIGHT_MM` = 1000 | Validated height, mm |
| `_widthInput` (21) | `widthInput` (46–51) | string | `'1200'` | Raw text in `#width` until blur |
| `_heightInput` (22) | `heightInput` (53–58) | string | `'1000'` | Raw text in `#height` until blur |
| `_frameColor` (23) | `frameColor` (60–65) | string | `'Anthracite'` | Display label used as the key |
| `_glassType` (24) | `glassType` (67–72) | string | `'Double Glazing'` | Display label used as the key |
| `_frontSashOpen` (25) | `frontSashOpen` (74–79) | number | 0 | Normalised opening, [0,1] |
| `_backSashOpen` (26) | `backSashOpen` (81–86) | number | 0 | Normalised opening, [0,1] |

Derived getters: `frontSashPercent` (88), `backSashPercent` (92–94), `maxFrontSashPercent` (96–98), `maxBackSashPercent` (100–102), `estimatedPrice` (104–106: `width × height × 0.015`).

### 2.2 Dimension limits [EXISTING]

| Limit | `app.ts` (4–9) | Component (84–89) | `app.html` attribute | `app.css` fallback |
|---|---|---|---|---|
| Width default | 1200 | 1200 | — | `--window-w` fallback 1200 (`app.css` 275) |
| Width min / max | 300 / 4000 | 300 / 4000 | `min`/`max` (48–49) | — |
| Width step | — | — | `step="10"` (50) | — |
| Height default | 1000 | 1000 | — | `--window-h` fallback 1000 (`app.css` 276) |
| Height min / max | 300 / 3000 | 300 / 3000 | `min`/`max` (68–69) | — |
| Height step | — | — | `step="10"` (70) | — |

The `step` attribute is a browser hint only. No code enforces it [EXISTING].

### 2.3 Frame colour options [EXISTING]

| Label (wire value = display text) | `<select>` option (`app.html`) | Component preset key (`FRAME_PRESETS`) | CSS selector (`app.css`) |
|---|---|---|---|
| Anthracite (default) | 87–91 | line 208 | `.window[data-frame="Anthracite"]` (362) |
| White | 87–91 | line 225 | `[data-frame="White"]` (367) |
| Jet Black | 87–91 | line 242 | `[data-frame="Jet Black"]` (372) |
| Aluminium Grey | 87–91 | line 259 | `[data-frame="Aluminium Grey"]` (377) |
| Golden Oak | 87–91 | line 276 | `[data-frame="Golden Oak"]` (382) |

`FRAME_PRESETS` spans lines 206–292. Each value is an object of type `FrameMaterialPreset` (interface, lines 58–70, **module-private**) with 12 numeric fields: `color`, `mullionColor`, `metalness`, `roughness`, `clearcoat`, `clearcoatRoughness`, `envMapIntensity`, `mullionMetalness`, `mullionRoughness`, `mullionClearcoat`, `mullionClearcoatRoughness`, `mullionEnvMapIntensity`.

### 2.4 Glass options [EXISTING]

| Label | `<select>` option | Component preset key (`GLASS_PRESETS`) | CSS selector |
|---|---|---|---|
| Double Glazing (default) | 103–106 | line 296 | `[data-glass="Double Glazing"]` (388) |
| Triple Glazing | 103–106 | line 308 | `(392)` |
| Laminated Safety Glass | 103–106 | line 320 | `(396)` |
| Tinted Solar Glass | 103–106 | line 332 | `(400)` |

`GLASS_PRESETS` spans lines 294–343. Values are `GlassMaterialPreset` (interface, lines 73–80, **module-private**) with 7 numeric fields: `color`, `opacity`, `roughness`, `clearcoat`, `clearcoatRoughness`, `reflectivity`, `envMapIntensity`.

The component's default labels are `DEFAULT_FRAME_COLOR = 'Anthracite'` (203) and `DEFAULT_GLASS_TYPE = 'Double Glazing'` (204).

### 2.5 Sash opening values [EXISTING]

- Range: 0 to 100 percent in the UI (`step="1"`, `min="0"`, `[max]` bound to `maxFrontSashPercent` / `maxBackSashPercent`, `app.html` 116–141).
- Normalised storage: `[0, 1]` ratios in `App` (25–26) and two-way `model()` inputs on the component (441–442, default 0).
- Coupling rule: `front + back ≤ 1`. `App.clampSashOpen` (181–188) clamps each sash to `1 − other`. The component's rule is `syncSashOpenState` (1997; precedence described in the M0 spec §4.3.5). Non-finite values become 0 in `clampUnit` (1966).

### 2.6 Existing validation responsibilities [EXISTING]

| Responsibility | Location | Behaviour |
|---|---|---|
| Dimension parse and fallback | `App.validateDimension` (159–171) | Trim; empty → default; else `clampFinite` |
| Finite check and clamp | `App.clampFinite` (173–179) | Non-finite → fallback; otherwise clamp to [min, max] |
| Dimension commit on blur | `App.commitWidthInput` (130–139), `commitHeightInput` (148–157) | Re-validate; write back text |
| Sash clamp | `App.clampSashOpen` (181–188) | Clamp to `1 − other`, non-finite → 0 |
| Dimension clamp (3D) | `clampMm` (1898), used at 746, 748, 1024, 1026 | Non-finite → fallback |
| Unit clamp (3D) | `clampUnit` (1966) | Non-finite → 0; clamp [0,1] |
| Sash coupled rule (3D) | `syncSashOpenState` (1997), `setInteractiveSashOpen` (1973) | Precedence rule: front-only, rear-only, both-changed `else` branch |
| Unknown option fallback | `applyFrameColor` (954–979, fallback at 959), `applyGlassType` (981–1006, fallback at ~986) | Silent fallback to the default preset |

### 2.7 Duplicated constants and rules [EXISTING]

| # | Rule or constant | Locations | M1 treatment |
|---|---|---|---|
| D1 | Dimension defaults, min, max | `app.ts` 4–9; component 84–89; `app.html` 48–49, 68–69; `app.css` 275–276 (CSS fallback only) | **Centralise** constants in catalogue. `app.css` untouched. |
| D2 | Dimension step | `app.html` 50, 70 | **Keep** in template in M1 (no data consumer yet); optional bind to catalogue (AD-19). |
| D3 | Default frame and glass labels | `app.ts` 23–24; component 203–204 | **Centralise** via catalogue defaults; same strings. |
| D4 | Frame option list | `app.html` 87–91; `FRAME_PRESETS` keys; `app.css` selectors | **Centralise** list in catalogue; template rendered from it. CSS remains label-keyed. |
| D5 | Glass option list | `app.html` 103–106; `GLASS_PRESETS` keys; `app.css` selectors | Same as D4. |
| D6 | Dimension clamp | `App.clampFinite` (173–179); component `clampMm` (1898) | **Keep both in M1** (behaviour, not constants). Consolidate in **M2**. |
| D7 | Sash clamp | `App.clampSashOpen` (181–188); component `clampUnit`/`syncSashOpenState` (1966, 1997) | **Keep both**. Consolidate in **M2** (KD-4 normalisation policy). |
| D8 | Price formula | `App.estimatedPrice` (104–106); note text `app.html` 228–230 | **Untouched in M1** (M3, Q2). |
| D9 | Sash maximum percentages | `App` 96–102 | Untouched in M1. |

### 2.8 Dependencies between `App` and the 3D component [EXISTING]

- `App` imports `WindowPreview3dComponent` (`app.ts` line 2) and lists it in `imports` (line 14).
- `app.html` 210–216 binds `[width]`, `[height]`, `[frameColor]`, `[glassType]` (one-way) and `[(frontSashOpen)]`, `[(backSashOpen)]` (two-way).
- The component does not import `App`. It owns its own copies of the dimension constants and both preset maps.
- The component's `export { WindowPreview3dComponent as WindowPreview3d }` alias (line 2563) must remain.
- Specs construct `App` through `TestBed.createComponent(App)` (`app.spec.ts` lines 60, 81). No spec calls `new App()`.

### 2.9 Test anchors (M0 Rev 6 and static count) [EXISTING / EXT-REPORTED]

- Declarations per file (static count, this session): `app.spec.ts` 6 (5 `it` + 1 `it.each`); component spec 36 (29 `it` + 7 `it.each`). Total 42, which matches M0 §4.7. **Case counts were not re-executed** (EXT-REPORTED: 75 = 11 App + 64 component).

### 2.10 Source-anchor corrections [EXISTING]

The following citations in earlier documents do not match the 475951b archive. **Use only the archive anchors in this specification.**

| Document and claim | Cited | Archive (475951b) | Note |
|---|---|---|---|
| Roadmap §3 / pricing §1 / config §1.9: `estimatedPrice` | `app.ts` 96–98 | **104–106** | 96–98 is `maxFrontSashPercent` |
| Config §1.4: `validateDimension` | 151–163 | **159–171** | |
| Config §1.4: `clampFinite` | 165–171 | **173–179** | |
| Config §1.6: `clampSashOpen` | 173–180 | **181–188** | |
| Roadmap §3 M1: `applyFrameColor` | 934 | **954** | |
| Roadmap §3 M1: `applyGlassType` | 961 | **981** | |
| Roadmap §3 M6: `buildSlidingSash` / `buildHandle` / `buildLockMechanism` | 1688 / 1791 / 1837 | **1708 / 1811 / 1857** | Roadmap cites baseline 933ea26 |
| Config §1.7: `rebuildWindowGeometry` | 989–1121 | **1009** (start) | |
| Roadmap §3 M4: constructor effects | 713–776 | **effects at 737, 760, 772, 784** | |
| Config §1.6 / tech §1.6: `syncSashOpenState` | 1977–2017 | **1997** (start; M0 cites 1997–2022) | |
| Config §1.6: `setInteractiveSashOpen` | ~1953 | **1973** | |
| Pricing §1: price display | `app.html` 217 | **226** (`quote__number`); live region **225** | |
| Pricing §1: note | 219–221 | **228–230** | |
| Pricing §1: price panel | 211–222 | **220–230** | |
| Roadmap §3 M1: `app.html` option lists | 87–91, 103–106 | **87–91, 103–106** | Correct |
| Roadmap §2 R-1 | `app.spec.ts` 221 | 221 is inside the sash-sync test starting at 104 | Price assertion is at 85/90 |

**Missing-input claims closed for the archive.** Roadmap §8, pricing §11.3 and config §10.3 list `tsconfig.app.json`, `tsconfig.spec.json`, `package-lock.json` and `public/` as missing. **The 475951b archive contains all four.** `tsconfig.app.json` includes `src/**/*.ts` and excludes `src/**/*.spec.ts`; `tsconfig.spec.json` includes `src/**/*.d.ts` and `src/**/*.spec.ts` with `types: ["vitest/globals"]`. Those earlier documents also refer to baseline `933ea26`, so their line anchors must not be trusted.

---

## 3. Product domain model (Task 2)

### 3.1 Scope rule

M1 defines types for **one product model only**: `sliding-two-sash-v1`, family `sliding`. No other family, no hardware, accessory, pricing, constraint, validation-result or serialisation type is introduced (see §3.10). Naming follows AD-08 and the companion architecture.

### 3.2 Identifier types [PROPOSED]

Stable identifiers are plain lowercase kebab-case strings. They never equal a display label (AD-02).

```ts
// src/app/configurator/domain/ids.ts  — no imports
export type ProductFamilyId = 'sliding';
export type ProductModelId = 'sliding-two-sash-v1';
export type FrameFinishId =
  | 'anthracite'
  | 'white'
  | 'jet-black'
  | 'aluminium-grey'
  | 'golden-oak';
export type GlazingId =
  | 'double-glazing'
  | 'triple-glazing'
  | 'laminated-safety-glass'
  | 'tinted-solar-glass';
export type SashId = 'front' | 'rear';
export type DimensionAxis = 'width' | 'height';
```

The literal unions are the compile-time source of truth. The catalogue is typed `Record<FrameFinishId, …>` and `Record<GlazingId, …>`, so a missing or extra entry is a compile error (§4.2).

### 3.3 Dimension types [PROPOSED]

```ts
// src/app/configurator/domain/dimensions.ts  — no imports
export interface DimensionAxisLimits {
  readonly minMm: number;
  readonly maxMm: number;
  readonly defaultMm: number;
  readonly stepMm: number;      // data only in M1; the browser step hint stays in the template
}

export interface DimensionLimits {
  readonly width: DimensionAxisLimits;
  readonly height: DimensionAxisLimits;
}
```

Values for `sliding-two-sash-v1` (from §2.2): width `{300, 4000, 1200, 10}`, height `{300, 3000, 1000, 10}`.

### 3.4 Sash types [PROPOSED]

```ts
// src/app/configurator/domain/opening.ts  — imports ./ids
import type { SashId } from './ids';

export interface SashDefinition {
  readonly id: SashId;
  readonly role: 'sliding';     // only role in M1; 'fixed' is a later extension point
}

export interface SashState {
  readonly openRatio: number;   // normalised [0, 1]. Range is NOT enforced in M1 (M2 owns it).
}
```

The M1 `SashState` is a data shape only. It carries no clamping, because the existing clamp rules stay in `App` and the component until M2 (AD-13).

### 3.5 Configuration type [PROPOSED]

```ts
// src/app/configurator/domain/configuration.ts  — imports ./ids, ./opening
import type { FrameFinishId, GlazingId, ProductModelId, SashId } from './ids';
import type { SashState } from './opening';

export interface WindowConfiguration {
  readonly schemaVersion: 1;                    // present; first used in M5 (AD-07)
  readonly productModelId: ProductModelId;
  readonly dimensionsMm: { readonly widthMm: number; readonly heightMm: number };
  readonly frameFinishId: FrameFinishId;
  readonly glazingId: GlazingId;
  readonly sashes: { readonly [K in SashId]: SashState };
}
```

Fields deliberately **absent** in M1: `hardwareIds`, `accessoryIds` (M6, D-4), `catalogueVersion` (M5), `ValidatedConfiguration` brand (M2). The `sashes` type is written as an explicit `{ front; rear }` object, not an index signature, to satisfy `noPropertyAccessFromIndexSignature`.

### 3.6 Product model definition [PROPOSED]

```ts
// src/app/configurator/domain/product-model.ts  — imports ./ids, ./dimensions, ./opening
import type { DimensionLimits } from './dimensions';
import type { FrameFinishId, GlazingId, ProductFamilyId, ProductModelId } from './ids';
import type { SashDefinition } from './opening';

export interface ProductModelDefinition {
  readonly id: ProductModelId;
  readonly family: ProductFamilyId;
  readonly label: string;                       // not displayed in M1
  readonly dimensions: DimensionLimits;
  readonly frameFinishIds: readonly FrameFinishId[];  // allowed, in display order
  readonly glazingIds: readonly GlazingId[];          // allowed, in display order
  readonly defaultFrameFinishId: FrameFinishId;
  readonly defaultGlazingId: GlazingId;
  readonly sashes: readonly SashDefinition[];         // front, rear
}
```

No `rules`, no `pricing`, no `constraints` (M2/M3). The companion's `ProductModelDefinition.rules` is deferred deliberately.

### 3.7 Default configuration [PROPOSED]

```ts
// src/app/configurator/domain/default-configuration.ts  — imports ./configuration, ./product-model
export function defaultConfiguration(model: ProductModelDefinition): WindowConfiguration {
  return {
    schemaVersion: 1,
    productModelId: model.id,
    dimensionsMm: {
      widthMm: model.dimensions.width.defaultMm,
      heightMm: model.dimensions.height.defaultMm,
    },
    frameFinishId: model.defaultFrameFinishId,
    glazingId: model.defaultGlazingId,
    sashes: {
      front: { openRatio: 0 },
      rear: { openRatio: 0 },
    },
  };
}
```

It returns a **new object on every call** (DC-02). In M1 it is used only by tests and by the catalogue-consistency checks. `App` does not yet use it, because `App` state stays in signals until M2.

### 3.8 Lookup result types [PROPOSED]

```ts
// src/app/configurator/catalogue/lookup.ts (types exported from here; no Angular, no DOM)
export interface UnknownIdWarning {
  readonly code: 'unknown-frame-finish' | 'unknown-glazing' | 'unknown-product-model';
  readonly input: string;      // the value that was not recognised
  readonly usedId: string;     // the id that was used instead (the default)
}

export type LookupResult<T> =
  | { readonly found: true; readonly value: T }
  | { readonly found: false; readonly value: T; readonly warning: UnknownIdWarning };
```

`value` is always present, so rendering can use it exactly as the present silent fallback does (AD-05). The warning is data only. It is **not logged**, because the M0 console-clean test U-13 would fail.

### 3.9 Render presets (moved unchanged) [PROPOSED]

```ts
// src/app/configurator/catalogue/render-presets.ts  — no imports
export interface FrameRenderPreset {        // was FrameMaterialPreset, component lines 58–70
  readonly color: number;
  readonly mullionColor: number;
  readonly metalness: number;
  readonly roughness: number;
  readonly clearcoat: number;
  readonly clearcoatRoughness: number;
  readonly envMapIntensity: number;
  readonly mullionMetalness: number;
  readonly mullionRoughness: number;
  readonly mullionClearcoat: number;
  readonly mullionClearcoatRoughness: number;
  readonly mullionEnvMapIntensity: number;
}

export interface GlazingRenderPreset {      // was GlassMaterialPreset, component lines 73–80
  readonly color: number;
  readonly opacity: number;
  readonly roughness: number;
  readonly clearcoat: number;
  readonly clearcoatRoughness: number;
  readonly reflectivity: number;
  readonly envMapIntensity: number;
}
```

Field names, types and **every numeric value** are copied verbatim from the baseline. The shape is not re-expressed as PBR specs (AD-10). Exporting them is a visibility change for two module-private interfaces. It is allowed in M1 because it adds no runtime behaviour.

### 3.10 Explicitly excluded from M1

| Excluded | Why | Milestone |
|---|---|---|
| Any family other than `'sliding'` | Assignment: no new families in M1 | M7 (D-1) |
| `HardwareOption`, `HardwareSelection`, `AccessoryOption`, `SelectedAccessory` | Hardware is always-on today (A-5); selection is D-4 | M6 |
| `ConfigurationConstraint`, `ValidationResult`, `ValidationIssue`, `ValidatedConfiguration` | Validation engine | M2 |
| `PricingModelSpec`, `PriceRule`, any pricing field on the catalogue | Pricing is placeholder until M3 | M3 |
| `ConfiguratorStore` | State facade | M2 |
| `SlidingKinematics`, `resolveSashOpenRatios` | Sash normalisation and kinematics | M2 / M4 |
| `WindowRenderSpec`, `toRenderSpec` | Render contract | M4 |
| Serialisation, `catalogueVersion`, `RestoreResult` | Export/import | M5 |
| `FrameFinishPbrSpec`, `swatchCssHex`, `edgeCssRgba` | Re-shapes presets; adds CSS duplicates with no consumer | Not planned (AD-10, AD-11) |
| Namespaced ids (`finish.*`, `glass.*`, `prod.*`) | Conflicts with companion examples (AD-02) | — |

### 3.11 Future extension points (windows and doors)

The M1 design does not need a rewrite to add products. The mechanism is:

1. **New family:** add one literal to `ProductFamilyId`. Add one model definition under `catalogue/`. The exhaustive switch sites (only the builder registry, M7) fail to compile until a builder is registered.
2. **New model:** add a `ProductModelDefinition` with its own `dimensions`, option subsets and `sashes`. Shared code receives the model as a parameter; it never branches on the family name (roadmap M7 acceptance).
3. **Geometry:** a builder registered by `ProductModelId` (M7, D-8). M1 does not create the registry.
4. **Option sets:** a new option kind (hardware, accessories) is a new catalogue array plus a new optional field on `WindowConfiguration` (M6). It does not change `FrameFinishId` or `GlazingId`.
5. **Doors:** a door model needs a different `dimensions` range and sash kind (`hinged`, `sliding-door`). These are new `SashDefinition.role` literals and a new family literal, not changes to the window types.

What is avoided now: a six-family discriminated union, per-family configuration unions, and per-family constraint objects (Antigravity §4.2–4.4). None of these has a consumer in M1, and they would fix guesses about door and multi-panel geometry before any product decision exists (D-1).

---

## 4. Catalogue architecture (Task 3)

### 4.1 Structure

```
src/app/configurator/
├── domain/                              # pure types and one pure function; no data
│   ├── ids.ts
│   ├── dimensions.ts
│   ├── opening.ts
│   ├── configuration.ts
│   ├── product-model.ts
│   └── default-configuration.ts
└── catalogue/                           # pure data and pure lookup
    ├── render-presets.ts                # preset interfaces (types)
    ├── frame-finishes.ts                # 5 FrameFinishSpec entries, preset values moved verbatim
    ├── glazings.ts                      # 4 GlazingSpec entries, preset values moved verbatim
    ├── sliding-two-sash-v1.ts           # ProductModelDefinition for the one M1 model
    ├── catalogue.ts                     # the registry object, built from the above
    └── lookup.ts                        # LookupResult types and pure lookup functions
```

### 4.2 Typed registry [PROPOSED]

```ts
// catalogue/frame-finishes.ts
import type { FrameFinishId } from '../domain/ids';
import type { FrameRenderPreset } from './render-presets';

export interface FrameFinishSpec {
  readonly id: FrameFinishId;
  readonly label: string;                 // today's display text and M1 wire value
  readonly renderPreset: FrameRenderPreset;
}

export const FRAME_FINISHES = [
  { id: 'anthracite', label: 'Anthracite', renderPreset: { /* verbatim copy of FRAME_PRESETS 'Anthracite' */ } },
  { id: 'white', label: 'White', renderPreset: { /* verbatim copy of 'White' */ } },
  { id: 'jet-black', label: 'Jet Black', renderPreset: { /* verbatim copy of 'Jet Black' */ } },
  { id: 'aluminium-grey', label: 'Aluminium Grey', renderPreset: { /* verbatim copy of 'Aluminium Grey' */ } },
  { id: 'golden-oak', label: 'Golden Oak', renderPreset: { /* verbatim copy of 'Golden Oak' */ } },
] as const satisfies readonly FrameFinishSpec[];
```

```ts
// catalogue/catalogue.ts
export interface Catalogue {
  readonly frameFinishes: readonly FrameFinishSpec[];  // display order
  readonly glazings: readonly GlazingSpec[];           // display order
  readonly models: readonly ProductModelDefinition[];
  readonly frameFinishById: ReadonlyMap<FrameFinishId, FrameFinishSpec>;
  readonly glazingById: ReadonlyMap<GlazingId, GlazingSpec>;
  readonly modelById: ReadonlyMap<ProductModelId, ProductModelDefinition>;
}
export const CATALOGUE: Catalogue = buildCatalogue(FRAME_FINISHES, GLAZINGS, MODELS);
```

Compile-time exhaustiveness: `FRAME_FINISHES` must satisfy `Record<FrameFinishId, FrameFinishSpec>`. Adding a literal to `FrameFinishId` without an entry becomes a type error. The same holds for `GlazingId` and `ProductModelId`.

Maps are built **once**, at module load, from the arrays. The arrays keep display order; the maps give O(1) lookup. Each preset object is stored once and referenced by both (§4.7).

### 4.3 Default-value ownership [PROPOSED]

The **product model owns its defaults** (`defaultFrameFinishId`, `defaultGlazingId`, `dimensions.*.defaultMm`). Nothing else holds a copy.

- `App` reads width and height defaults from `CATALOGUE.modelById.get('sliding-two-sash-v1').dimensions`, and the initial frame and glass labels from the default ids' `label`. Result: `'Anthracite'`, `'Double Glazing'`, 1200, 1000, exactly as today.
- The component reads its input defaults (lines 437–440) and `DEFAULT_*` values from the same source.
- The catalogue's own `DEFAULT_*` literals are removed from `app.ts` and the component.

### 4.4 Stable identifier conventions [PROPOSED]

| Entity | Pattern | Example | Note |
|---|---|---|---|
| Family | lowercase word | `sliding` | |
| Model | `<family>-<description>-v<n>` | `sliding-two-sash-v1` | Version suffix allows a new model without changing the old one |
| Frame finish | kebab-case of the label | `jet-black` | Stable across label edits |
| Glazing | kebab-case of the label | `laminated-safety-glass` | |
| Sash | `front` / `rear` | `rear` | Renderer maps `rear` → `back` at its boundary (D-6, AD-25) |

Rules: ASCII, lowercase, `^[a-z0-9]+(-[a-z0-9]+)*$`, unique within its kind. Identifiers are never reused for a different option. A renamed label keeps its id.

### 4.5 Display-label separation and the M1 wire format

- Each finish and glazing has `id` (code key) and `label` (display text).
- **In M1 the `label` is also the wire value**: `<option [value]>`, `frameColor`/`glassType` inputs, `data-frame`/`data-glass` attributes and the CSS selectors all use it. This is forced by the M0 test OPT-01, which asserts option values equal the labels in order, and by `app.css` attribute selectors (AD-03).
- Consequently a **single** `label` field is kept. No separate `legacyLabel` field is added, because it would hold the same string (AD-04).
- Switching the wire value to ids is an M4/M5 change (DF-03), with its own CSS and test migration.

### 4.6 Configuration compatibility in M1

- `App` remains signal-based and label-based in M1. Its public getters and setters are unchanged (M0 §8.1 list).
- The mapping layer exists and is tested, but is **not yet used for state**:
  - `resolveFrameFinishByLabel(catalogue, label): LookupResult<FrameFinishSpec>`
  - `resolveGlazingByLabel(catalogue, label): LookupResult<GlazingSpec>`
  - `resolveFrameFinishById(catalogue, id: string): LookupResult<FrameFinishSpec>`
  - `resolveGlazingById(catalogue, id: string): LookupResult<GlazingSpec>`
  - `resolveProductModelById(catalogue, id: string): LookupResult<ProductModelDefinition>`
- Round-trip rule (OL-01, OL-02): `resolveFrameFinishByLabel(c, f.label).value.id === f.id` for every entry, and the reverse.
- M2 uses these helpers in the store. M4 switches the component input to ids.

### 4.7 Unknown identifiers [PROPOSED]

| Input | Result | UI effect in M1 |
|---|---|---|
| Unknown label (e.g., `'Unknown Frame'`) | `found: false`, `value` = default entry, `warning` set | None. Same default as today (`applyFrameColor` line 959; component spec 1289–1308). |
| Empty string | `found: false` with default | Same as today |
| Id passed to a label resolver (e.g., `'anthracite'`) | `found: false` with default | Not reachable from UI in M1 |
| Unknown id to an id resolver | `found: false` with default | Not reachable in M1 |

Rules: never throws; never returns `undefined`; never logs (AD-05); the default is returned by **reference** from the catalogue, so `applyFrameColor`'s identity guard (`appliedFramePreset === preset`, line 960) keeps its present behaviour.

### 4.8 Catalogue integrity rules

Each rule is a test (§8). Failure blocks the milestone.

| Rule | Check |
|---|---|
| CI-01 | Ids are unique within each of: frame finishes, glazings, models |
| CI-02 | Every id matches the kebab-case pattern |
| CI-03 | Labels are non-empty and unique within each option list |
| CI-04 | Each model's `defaultFrameFinishId` is in its `frameFinishIds`; same for glazing |
| CI-05 | Every id listed by a model resolves to a catalogue entry; every entry carries a render preset object |
| CI-06 | For each axis: `0 < stepMm`, `minMm < maxMm`, `minMm ≤ defaultMm ≤ maxMm`, `defaultMm % stepMm === 0` |
| CI-07 | Option order equals the baseline order (Anthracite, White, Jet Black, Aluminium Grey, Golden Oak; Double Glazing, Triple Glazing, Laminated Safety Glass, Tinted Solar Glass) |
| — | Compile-time: `Record<FrameFinishId, …>`, `Record<GlazingId, …>` exhaustiveness (type gate, not a test case) |

---

## 5. Dependency boundaries (Task 4)

### 5.1 Direction

```
domain/  ◄── catalogue/ ◄── App (M1: options, limits)  ◄── app.html
   ▲             ▲        ◄── WindowPreview3dComponent (M1: presets, limits)
   │             │
   │             ├── pricing/ (M3)     ── may import domain, catalogue; never three, Angular, app, component
   │             └── rendering/ (M4)   ── may import domain, catalogue; produces a plain WindowRenderSpec
   └── state/ConfiguratorStore (M2)    ── may import domain, catalogue, validation, pricing; never three
```

### 5.2 Rules by module

| Module | May import | Must not import | Status |
|---|---|---|---|
| `configurator/domain/**` | nothing outside itself (type-only where needed) | `@angular/*`, `three`, DOM globals, `catalogue/`, pricing, `app`, component | **New in M1** |
| `configurator/catalogue/**` | `domain/**`, own files | `@angular/*`, `three`, DOM globals, `app`, component, pricing | **New in M1** |
| `App` (`app.ts`) | `catalogue/**` (options, limits), component, Angular | domain store (none in M1) | Modified in M1 (new import) |
| `WindowPreview3dComponent` | `catalogue/render-presets` (types), `catalogue/catalogue` (presets, limits), three, Angular | `app.ts`, `state/`, `pricing/` | Modified in M1 (new import) |
| `state/ConfiguratorStore` | `domain/**`, `catalogue/**`, `validation/**`, `pricing/**` | three, `app.ts`, component | M2 |
| `validation/**` | `domain/**`, `catalogue/**` | three, Angular | M2 |
| `pricing/**` | `domain/**`, `catalogue/**` | three, Angular, component, `app.ts` | M3 |
| `rendering/**` (adapter) | `domain/**`, `catalogue/**` | three, Angular | M4 |
| Component (after M4) | `rendering/**` types | `state/`, `pricing/` (never reads the store) | M4 |

### 5.3 Enforcement

- **Static import gate (G-M1-04).** A grep script fails the build if `configurator/domain` or `configurator/catalogue` contains `@angular`, `from 'three`, `document`, `window.`, `HTMLElement`, `console.`, or any pricing identifier. It is a shell gate, not a Vitest case (AD-23): `tsconfig.spec.json` restricts `types` to `vitest/globals`, so Node built-ins such as `fs` are not type-available to specs.
- **Type gate (G-M1-06).** `tsc -p tsconfig.app.json --noEmit` and `tsc -p tsconfig.spec.json --noEmit` must pass.
- **Pricing gate from M3.** The roadmap's "pricing imports nothing from three" check is added in M3, not M1.

### 5.4 New dependencies in M1 (only these)

1. `WindowPreview3dComponent` → `catalogue/*` (replaces its own constants and maps).
2. `App` → `catalogue/*` (replaces its constants and provides option lists).
3. `app.html` → `App` getters `frameOptions` and `glazingOptions` (new, additive).

No new npm package (roadmap guardrail 5).

---

## 6. Migration strategy (Task 5)

### 6.1 Preserved in M1 (must not change)

- Every visible label, option order and text (M0 OPT-01, U-11, DOM strings in §4.5 of M0).
- Defaults 1200 × 1000, Anthracite, Double Glazing, sashes 0/0 (App spec 85; R-1).
- Limits 300–4000 and 300–3000; `min`/`max`/`step` attributes (M0 DIM-01, App spec 153, component spec 641).
- Material preset values **and object identity** (M0 G-01 at component spec 1680, G-02 at 1820; R-14, R-15; OPT-02; unknown-preset guard at 1289–1308).
- Sash behaviour, drag, geometry caches and disposal (no code touched; M0 R-3–R-9).
- Placeholder pricing `width × height × 0.015` and `toFixed(2)` display (M0 PRC-01, P-03; Q2).
- CSS: `app.css` is not edited (budget: 7.05 kB against an 8 kB error limit; M0 R-8).
- The 2D and 3D markup and ARIA (M0 U-05.10, U-05.11, U-12).

### 6.2 Centralised in M1 (safe)

| Item | From | To | Risk control |
|---|---|---|---|
| Dimension defaults, min, max | `app.ts` 4–9; component 84–89 | `CATALOGUE` model `dimensions` | DL-01, CI-06, M0 DIM-01 |
| Default frame and glass | `app.ts` 23–24; component 203–204 | model default ids → labels | DC-01, M0 App spec 85 |
| Frame option list and order | `app.html` 87–91 | `FRAME_FINISHES` order; `@for` in template | M0 OPT-01, CI-07; DOM equivalence gate G-M1-10 |
| Glass option list and order | `app.html` 103–106 | `GLAZINGS` order; `@for` | Same |
| Frame preset values and identity | component 206–292 | `FRAME_FINISHES[i].renderPreset`; component map built from catalogue | RP-01, RP-03, M0 G-01, OPT-02 |
| Glass preset values and identity | component 294–343 | `GLAZINGS[i].renderPreset`; same | RP-02, RP-03, M0 G-02 |
| Preset types | component 58–80 (private) | `catalogue/render-presets.ts` (exported types) | Type gate |

Template detail: `<option>` elements are rendered with `@for (option of frameOptions; track option.id)`, `[value]="option.label"`, and text `{{ option.label }}`. The existing `[value]="frameColor"` binding on the `<select>` is kept. Because options are now generated, the initial selection must be verified (R-4, OPT-01 `selectedIndex === 0`).

### 6.3 Must wait (not in M1)

| Item | Why | Milestone |
|---|---|---|
| Clamping consolidation (`clampFinite` ↔ `clampMm`; `clampSashOpen` ↔ `clampUnit`/`syncSashOpenState`) | Behaviour change with KD-4 policy; needs differential tests | M2 |
| Sash normalisation function | Same | M2 (roadmap §M2) |
| `App` state typed to ids; store | State facade | M2 |
| Component inputs → one `renderSpec` input; rebuild-count strategy | Risk to R-3/R-7 | M4 |
| CSS selectors keyed by id or custom properties | CSS budget; attribute values change | M4 or later |
| Price formula, rounding and unit of 0.015 | Customer-visible; Q2, P-4, §11.3 item 2 | M3 |
| Hardware and accessories | D-4 | M6 |
| Builder registry, geometry extraction | D-8 | M4 / M7 |
| Shared test-helper consolidation | Would edit existing specs (forbidden by M0 gate 3 and the assignment) | Deferred (AD-16) |

### 6.4 Behavioural difference that M1 must not introduce

M1 must not make unknown inputs visible. Today an unknown frame or glass name is silently replaced by the default. M1 adds a *returned* warning that nothing renders. This is a documented residual of P-4 (silent fallback) and is closed in M2/M5.

---

## 7. File-level implementation plan (Task 6)

Paths are exact. "New" means created in M1. "Modified" means an existing file with the stated change only.

### 7.1 New files

| # | Path | Responsibility | Exports | Imports | Tests |
|---|---|---|---|---|---|
| 1 | `src/app/configurator/domain/ids.ts` | Identifier literal unions | `ProductFamilyId`, `ProductModelId`, `FrameFinishId`, `GlazingId`, `SashId`, `DimensionAxis` | none | CI-01, CI-02 (via catalogue), type gate |
| 2 | `src/app/configurator/domain/dimensions.ts` | Limit types | `DimensionAxisLimits`, `DimensionLimits` | none | DL-01, CI-06 |
| 3 | `src/app/configurator/domain/opening.ts` | Sash definition and state types | `SashDefinition`, `SashState` | `ids` | CI-05 |
| 4 | `src/app/configurator/domain/configuration.ts` | Configuration type | `WindowConfiguration` | `ids`, `opening` | DC-01 |
| 5 | `src/app/configurator/domain/product-model.ts` | Model definition type | `ProductModelDefinition` | `ids`, `dimensions`, `opening` | CI-04, CI-05 |
| 6 | `src/app/configurator/domain/default-configuration.ts` | Pure default factory | `defaultConfiguration` | `configuration`, `product-model` | DC-01, DC-02 |
| 7 | `src/app/configurator/catalogue/render-presets.ts` | Preset types moved unchanged | `FrameRenderPreset`, `GlazingRenderPreset` | none | RP-01, RP-02 |
| 8 | `src/app/configurator/catalogue/frame-finishes.ts` | 5 finishes with verbatim presets | `FrameFinishSpec`, `FRAME_FINISHES` | `ids`, `render-presets` | RP-01, RP-03, CI-01–CI-03, CI-07 |
| 9 | `src/app/configurator/catalogue/glazings.ts` | 4 glazings with verbatim presets | `GlazingSpec`, `GLAZINGS` | `ids`, `render-presets` | RP-02, RP-03, CI-01–CI-03, CI-07 |
| 10 | `src/app/configurator/catalogue/sliding-two-sash-v1.ts` | The one model: limits, allowed lists, defaults, sashes | `SLIDING_TWO_SASH_V1` | `domain/*` | DL-01, CI-04, CI-05, CI-06 |
| 11 | `src/app/configurator/catalogue/catalogue.ts` | Registry and maps | `Catalogue`, `CATALOGUE`, `buildCatalogue` | all catalogue files | CI-01–CI-07, OL-01–OL-05 |
| 12 | `src/app/configurator/catalogue/lookup.ts` | Lookup result types and pure lookups | `LookupResult`, `UnknownIdWarning`, `resolveFrameFinishByLabel`, `resolveGlazingByLabel`, `resolveFrameFinishById`, `resolveGlazingById`, `resolveProductModelById` | `catalogue`, `ids` | OL-01–OL-05, LK-01 |
| 13 | `src/app/configurator/domain/default-configuration.spec.ts` | Test file (no production code) | — | `default-configuration` | DC-01, DC-02 |
| 14 | `src/app/configurator/catalogue/catalogue-integrity.spec.ts` | Integrity suite | — | catalogue | CI-01–CI-07 |
| 15 | `src/app/configurator/catalogue/dimension-limits.spec.ts` | Limit equality to baseline | — | catalogue | DL-01 |
| 16 | `src/app/configurator/catalogue/option-lookup.spec.ts` | Lookup and warnings | — | lookup | OL-01–OL-05, LK-01 |
| 17 | `src/app/configurator/catalogue/render-presets.spec.ts` | Preset equality and identity | — | catalogue | RP-01–RP-03 |

### 7.2 Modified files

| # | Path | Change only | Not changed | Lines (baseline) |
|---|---|---|---|---|
| M-1 | `src/app/app.ts` | Delete constants 4–9; import limits and defaults from catalogue; initialise `_frameColor`/`_glassType` from catalogue default labels; add readonly getters `frameOptions` and `glazingOptions` (additive) | All getters, setters and methods; `clampFinite`, `clampSashOpen`, `validateDimension` bodies (M2) | 4–9, 23–24 |
| M-2 | `src/app/app.html` | `<option>` in `#frameColor` (87–91) and `#glassType` (103–106) rendered via `@for` over `frameOptions`/`glazingOptions`; `min`/`max` (48–49, 68–69) optionally bound to limits (values identical) | Every label, text, ARIA attribute, the price block, the sash block | 48–49, 68–69, 87–91, 103–106 |
| M-3 | `src/app/window-preview-3d/window-preview-3d.component.ts` | Delete constants 84–89 and the `FrameMaterialPreset`/`GlassMaterialPreset` interfaces (58–80); delete `DEFAULT_FRAME_COLOR`/`DEFAULT_GLASS_TYPE` (203–204); replace `FRAME_PRESETS` (206–292) and `GLASS_PRESETS` (294–343) with maps built from the catalogue; import types from catalogue | All lifecycle, geometry, sash, pointer, disposal code; `export { WindowPreview3dComponent as WindowPreview3d }` (2563); `WEBGL_RENDERER_FACTORY` and `SCENE_ENVIRONMENT_FACTORY` | 58–89, 203–343 |

Illustrative component change (signatures only, not production code):

```ts
// window-preview-3d.component.ts (M1 shape, illustrative)
import { CATALOGUE } from '../configurator/catalogue/catalogue';
import type { FrameRenderPreset, GlazingRenderPreset } from '../configurator/catalogue/render-presets';

const DEFAULT_WIDTH_MM = CATALOGUE.models[0].dimensions.width.defaultMm;  // or named export
const FRAME_PRESETS: ReadonlyMap<string, FrameRenderPreset> = new Map(
  CATALOGUE.frameFinishes.map((f) => [f.label, f.renderPreset] as const),
);
const GLASS_PRESETS: ReadonlyMap<string, GlazingRenderPreset> = new Map(
  CATALOGUE.glazings.map((g) => [g.label, g.renderPreset] as const),
);
```

Map keys stay labels in M1 (the input values are labels). Map values are the same catalogue objects, so `appliedFramePreset === preset` (line 960) and its glass twin (line 987) keep their semantics.

### 7.3 Protected and unchanged files

| Path | Status in M1 |
|---|---|
| `src/app/app.spec.ts` | **Unchanged** (M0 gate 3 and roadmap M2 acceptance) |
| `src/app/window-preview-3d/window-preview-3d.component.spec.ts` | **Unchanged** |
| `src/app/characterisation/**` (M0 files) | **Unchanged** |
| `testing/**` (M0 helpers and fingerprint) | **Unchanged** |
| `src/app/app.css`, `src/app/window-preview-3d/window-preview-3d.component.css`, `src/styles.css` | **Unchanged** (CSS budget) |
| `src/app/window-preview-3d/window-preview-3d.component.html` | Unchanged |
| `package.json`, `package-lock.json`, `angular.json`, `tsconfig*.json`, `.gitignore`, `public/` | **Unchanged** |
| `docs/**` (existing) | Unchanged |

---

## 8. Testing specification (Task 7)

### 8.1 Placement and discovery

- New specs live under `src/app/configurator/**` so the **ordinary** suite (`npm test -- --watch=false`) discovers them. This is intentional and changes the ordinary count (AD-24). They are not placed under `testing/` (that location is for the separate fingerprint suite).
- All M1 tests are pure: no `TestBed`, no DOM, no `three`. They run in the Vitest environment the project already uses.
- Fixtures for RP-01 and RP-02 are **copied from the baseline source lines** (component 206–292 and 294–343) at implementation time. They are not typed from memory and not derived from the code under test.

### 8.2 Test cases

Declarations = `it` or `it.each` blocks. Cases = executed rows.

| ID | File | What it proves | Decl. | Cases | Expected behaviour |
|---|---|---|---|---|---|
| CI-01 | `catalogue-integrity.spec.ts` | Id uniqueness per kind (finishes, glazings, models) | 1 | 3 | No duplicate ids in each list |
| CI-02 | same | Id format | 1 | 1 | Every id matches `^[a-z0-9]+(-[a-z0-9]+)*$` |
| CI-03 | same | Labels non-empty and unique within each list | 1 | 2 | Finishes and glazings each |
| CI-04 | same | Defaults are members of their allowed lists | 1 | 1 | `defaultFrameFinishId` and `defaultGlazingId` included |
| CI-05 | same | Every listed id resolves; every entry has a preset | 1 | 2 | Finishes; glazings |
| CI-06 | same | Dimension invariants for width and height | 1 | 2 | `0 < step`, `min < max`, `min ≤ default ≤ max`, `default % step = 0` |
| CI-07 | same | Option order equals baseline order | 1 | 2 | Exact arrays of labels (§4.8) |
| DL-01 | `dimension-limits.spec.ts` | Limits equal baseline literals | 1 | 6 | width min 300, max 4000, default 1200; height min 300, max 3000, default 1000 (one row each) |
| DC-01 | `default-configuration.spec.ts` | Default configuration equals baseline defaults | 1 | 1 | `{1200, 1000, anthracite, double-glazing, rear 0, front 0}` and model id |
| DC-02 | same | Factory returns a new object each call | 1 | 1 | Two calls: `!==` and mutating one does not change the other |
| OL-01 | `option-lookup.spec.ts` | Finish label → id → same entry, all 5 | 1 | 5 | `resolveFrameFinishByLabel(label).found === true` and id round-trips |
| OL-02 | same | Glazing label round trip, all 4 | 1 | 4 | Same for glazings |
| OL-03 | same | Unknown finish label: default plus warning | 1 | 3 | Rows `'Unknown Frame'`, `''`, `'anthracite'` → `found: false`, value = Anthracite, `warning.code === 'unknown-frame-finish'` |
| OL-04 | same | Unknown glazing label: default plus warning | 1 | 2 | Rows `'Unknown Glass'`, `'Triple glazing'` (case differs) → Double Glazing plus warning |
| OL-05 | same | Id resolvers accept ids; reject labels | 1 | 2 | One case per kind: all ids `found: true`; `'Anthracite'` as an id → `found: false` |
| LK-01 | same | Lookups never log | 1 | 1 | `console.log/warn/error` spies not called during all OL calls |
| RP-01 | `render-presets.spec.ts` | Finish presets equal baseline values | 1 | 5 | `toEqual` per finish against the copied fixture (12 fields) |
| RP-02 | same | Glazing presets equal baseline values | 1 | 4 | `toEqual` per glazing against the copied fixture (7 fields) |
| RP-03 | same | Preset identity is stable | 1 | 2 | (a) `resolveFrameFinishByLabel(c, l).value.renderPreset` is the same object on repeated calls; (b) same for glazing and for an unknown-label fallback (returns the default entry's object) |

**Totals.** Declarations: 7 + 1 + 2 + 6 + 3 = **19**. Cases: 13 + 6 + 2 + 17 + 11 = **49**. (Check: CI 3+1+2+1+2+2+2 = 13; DL 6; DC 1+1 = 2; OL 5+4+3+2+2+1 = 17; RP 5+4+2 = 11.)

### 8.3 Gates that are not Vitest cases

| Gate | Purpose | Method |
|---|---|---|
| G-M1-04 | Domain and catalogue import boundary (§5.3) | grep script; zero matches |
| G-M1-06 | Type checks | `tsc` on both tsconfigs |
| G-M1-10 | DOM equivalence of form controls | Snapshot of `form` markup captured **from the M0 tree before any M1 edit**, compared after (roadmap M1 acceptance) |
| G-M1-07 | Full suite | `npm test -- --watch=false` three times |

### 8.4 Regression verification against M0

| M1 change | Guarded by M0 (or existing) tests |
|---|---|
| Dimension constants moved | DIM-01 (DOM min/max, commit rows), DIM-02, App spec 153 (validation table), component spec 641 (clamp table), R-1 (App spec 85) |
| Option lists rendered from catalogue | OPT-01 (values, order, selectedIndex, change path), U-11 (strings), U-12 (label `for` associations), U-05.10/11 (ARIA) |
| Frame preset move and identity | G-01 (component spec 1680), OPT-02 (seven material transitions with sash open), R-15, component spec 1289–1308 (unknown fallback, no render) |
| Glass preset move and identity | G-02 (component spec 1820), OPT-02, R-15 |
| Default frame/glass labels from catalogue | PRC-01 (price independence across 20 colour × glass rows), U-11 default caption, U-05.10 |
| Component imports catalogue | Entire component spec (64 cases EXT-REPORTED), R-3, R-6, R-9, GEO-01 (32 geometries), FP-01 unaffected |
| Any `App` change | App spec (11 cases EXT-REPORTED), U-13 (console-clean interactions) |

### 8.5 Coverage not duplicated

M1 adds no DOM, pricing, drag, lifecycle or geometry test. Those are M0's responsibility. The M1 tests cover only the new domain and catalogue behaviour.

### 8.6 Expected totals after M1 (estimate)

| Suite | Before M1 (M0 expected, TBR) | M1 added | After M1 (estimate) |
|---|---|---|---|
| Ordinary suite, declarations | 71 | 19 | 90 |
| Ordinary suite, cases | 146 | 49 | **195** |
| Fingerprint suite | 3 cases | 0 | 3 |

Every "before" value is **pending** M0 execution (§9.10). Do not record 195 as a result until the run shows it.

---

## 9. Implementation sequence, gates and acceptance (Task 8)

### 9.1 Preconditions (all required)

| # | Precondition | Source | Status |
|---|---|---|---|
| P-1 | M0 implemented, verified and independently accepted | M0 §9.2 | **[PENDING]** |
| P-2 | M0 final commit hash | M0 §9.1 gate 17 | **[PENDING]** |
| P-3 | Executed M0 counts (146 ordinary, 3 fingerprint) and runtimes | M0 §9.3 | **[PENDING]** |
| P-4 | M0 build sizes and warnings | M0 §9.1 gates 10–11 | **[PENDING]** |
| P-5 | Freebuff M0 verdict with blocking findings resolved | M0 §9.1 gate 18 | **[PENDING]** |
| P-6 | Owner authorisation to start M1 | Assignment; roadmap §4 | **[PENDING]** |
| P-7 | Decisions in the register marked "Approve" (AD-01 to AD-26) | Register | **[DECISION]** |
| P-8 | DOM snapshot captured from the M0 tree (G-M1-10) | This spec | Created by implementer before any edit |

### 9.2 Implementation sequence

Each step ends with its gate. A failing gate stops the step (§9.4).

| Step | Work | Gate before next step |
|---|---|---|
| S0 | Record the M1 starting state: branch, HEAD, `git status --porcelain -uall`, `git stash list`, lockfile unchanged. Capture the DOM snapshot (P-8). | Logged to `docs/evidence/p2-m1-*` |
| S1 | Create the domain types (files 1–6). No runtime wiring. | G-M1-04, G-M1-06 pass |
| S2 | Create `render-presets.ts`, `frame-finishes.ts`, `glazings.ts`, `sliding-two-sash-v1.ts`, `catalogue.ts`, `lookup.ts` (files 7–12). Values copied from baseline. | DL-01, CI-*, RP-*, OL-*, LK-01, DC-* pass; G-M1-04, G-M1-06 |
| S3 | Wire the component (M-3). Import only; no logic edit. | Full component spec unchanged and green; M0 G-01, G-02, OPT-02, R-15 green |
| S4 | Wire `App` (M-1) and template (M-2). | App spec unchanged and green; M0 OPT-01, U-11, U-12, DIM-01, PRC-01 green; G-M1-10 snapshot identical |
| S5 | Full verification (§9.6). | All gates |
| S6 | Hand-over to Freebuff. **No commit.** | Freebuff acceptance (§9.8) |

### 9.3 Allowed and forbidden files

**Allowed (new):** `src/app/configurator/**` (files 1–17 in §7.1), `docs/evidence/p2-m1-*.log`.

**Allowed (modified):** `src/app/app.ts`, `src/app/app.html`, `src/app/window-preview-3d/window-preview-3d.component.ts` — **only** the changes listed in §7.2.

**Forbidden:** everything in §7.3, including `app.spec.ts`, the component spec, all M0 characterisation files, `testing/**`, `app.css`, any config, `package*.json`, the stash, and existing `docs/`.

### 9.4 Stop conditions

Stop and report (do not edit tests or configuration to pass):

1. Any M0 test, existing spec or M0 characterisation file fails, or must be edited.
2. Any DOM-snapshot difference in form controls (G-M1-10).
3. A new build warning, or any change to the two baseline warnings.
4. `app.css` size changes or any CSS edit is needed.
5. Any import-boundary violation (G-M1-04).
6. A preset value or identity differs from baseline (RP-*, G-01, G-02, R-15).
7. Any `console` output appears during interactions (U-13).
8. A change is needed in a forbidden file.
9. A type gate fails for a reason outside the new code.
10. Any product or pricing decision is required to proceed (would be M2/M3 scope).

### 9.5 Compatibility requirements

- `App` public API: every member in M0 §8.1 remains, with the same types and behaviour. `frameOptions` and `glazingOptions` are additive.
- `WindowPreview3dComponent` public API: all `input()`s, `model()`s, DI tokens and the `WindowPreview3d` alias are unchanged.
- Option values and `data-*` attributes remain display labels.
- Specs continue to use `TestBed`. No spec constructs `App` with `new` (verified §2.8); the design still keeps `App` constructible without DI for the future (M2).

### 9.6 Test and build verification

| Gate | Command | Pass condition |
|---|---|---|
| G-M1-01 | `git rev-parse HEAD`, `node -v`, `npm -v` | HEAD = the M0 final commit on the M1 branch; Node and npm as M0 |
| G-M1-02 | `git diff --quiet -- package.json package-lock.json angular.json tsconfig.json tsconfig.app.json tsconfig.spec.json` | Exit 0 |
| G-M1-03 | `git diff --name-only <M0-commit> -- src/app/app.spec.ts src/app/window-preview-3d/window-preview-3d.component.spec.ts src/app/characterisation testing` | Empty |
| G-M1-04 | Import-boundary grep (§5.3) | Zero matches |
| G-M1-05 | Grep for pricing identifiers in `configurator/**` (outside M1 test names) | Zero matches |
| G-M1-06 | `npx tsc -p tsconfig.app.json --noEmit` and `npx tsc -p tsconfig.spec.json --noEmit` | Exit 0 |
| G-M1-07 | `npm test -- --watch=false` ×3 | Exit 0 each; counts = §8.6 (195 cases if M0 = 146) |
| G-M1-08 | `npm run build` | Exit 0; warnings identical to M0 record; sizes recorded against M0 P-4 |
| G-M1-09 | `git diff --quiet -- src/app/app.css src/styles.css` | Exit 0 |
| G-M1-10 | DOM snapshot comparison (P-8) | Identical |
| G-M1-11 | M0 G2: dist markers | Zero helper markers in `dist/` |
| G-M1-12 | `git status --porcelain -uall` against §9.3 | Only allowed paths |
| G-M1-13 | `git diff --check` | Exit 0 |

### 9.7 Production behaviour preservation checklist

Verified by the gates above unless marked otherwise:

- [ ] Default render: 1200 × 1000, Anthracite, Double Glazing, sashes 0/0 (R-1, PRC-01, DC-01)
- [ ] Price `18000.00` (App spec 85); all 20 colour × glass rows unchanged (PRC-01)
- [ ] Width and height ranges and steps unchanged (DIM-01, DL-01, DOM snapshot)
- [ ] Option order and text unchanged (OPT-01, CI-07, snapshot)
- [ ] Preset values and object identity unchanged (RP-*, G-01, G-02, OPT-02, R-15)
- [ ] Unknown label silently defaults; no render (component spec 1289–1308)
- [ ] Sash behaviour unchanged (R-2–R-5; M0 S-06, SASH-*, PTR-*)
- [ ] Geometry caches and disposal unchanged (R-6–R-9; GEO-01)
- [ ] No console output introduced (U-13, LK-01)
- [ ] Build: same warnings; `app.css` unchanged; bundle delta recorded (not gated, except warnings)

### 9.8 Freebuff acceptance criteria

Freebuff receives the worktree, this specification, the register and the logs, but **not** the implementer's conclusions. It must:

1. Reproduce G-M1-01 to G-M1-13 independently.
2. Confirm §7.2 changes are the only edits to existing files, by diff.
3. Confirm each test ID in §8.2 exists once, with declaration and case counts as stated.
4. Confirm RP fixtures match the baseline source lines by spot-checking at least three values per preset.
5. Confirm no preset object is written to after creation (grep plus M0 OPT-02).
6. Confirm the component's preset maps hold the same object references as the catalogue (RP-03).
7. Confirm no domain or catalogue file imports `three`, Angular or the DOM.
8. Confirm no test in M1 relies on a private member of `App` or the component.
9. Report each finding as blocking or non-blocking.

### 9.9 Commit readiness criteria

All of the following, and explicit owner authorisation (M0 Q5 applies to M1 by the same rule):

- [ ] Gates G-M1-01 to G-M1-13 pass, with logs in `docs/evidence/`.
- [ ] Freebuff acceptance: no blocking findings open.
- [ ] Executed counts recorded; any difference from §8.6 explained and approved.
- [ ] Register decisions AD-01 to AD-26 marked approved or changed.
- [ ] No file outside the allow-list (G-M1-12).
- [ ] Commit message and any PR text carry the attribution lines required by the session.

### 9.10 Pending inputs (not invented)

| Input | Needed for | Status |
|---|---|---|
| M0 final commit hash | G-M1-01, G-M1-03 | [PENDING] |
| Executed M0 counts (146 / 3) and runtimes | §8.6 baseline | [PENDING] |
| M0 build sizes and warnings | G-M1-08 | [PENDING] |
| Freebuff M0 verdict | P-5 | [PENDING] |
| Owner decisions AD-01 to AD-26 | P-7 | [DECISION] |
| DOM snapshot of M0 tree | G-M1-10 | Created at S0 |
| Executed M1 counts | §8.6 | [PENDING] |

---

## 10. M1-specific risks

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| RK-01 | Preset object identity breaks, so re-selecting the same finish re-applies it | Medium | Medium (extra renders, geometry churn) | RP-03; G-01; OPT-02 (one render, zero disposals) |
| RK-02 | Dynamic `<option>` rendering changes the initial `<select>` selection | Medium | Medium (wrong default shown) | `[value]` order verified; OPT-01 `selectedIndex === 0`; snapshot |
| RK-03 | `track` by id changes focus behaviour when lists re-render | Low | Low | Lists are static in M1; focus check in M0 DOM tests |
| RK-04 | A copy error in preset values | Medium | High (visible colour change) | RP-01/RP-02 fixtures copied from source; Freebuff spot checks (§9.8 item 4) |
| RK-05 | Exporting the module-private preset types leaks more than intended | Low | Low | Types only; no runtime export beyond catalogue |
| RK-06 | Added ordinary-suite test files change the expected counts | Certain | Low | §8.6 stated; counts recorded, not assumed |
| RK-07 | `isolatedModules` requires type-only re-exports | Medium | Low (compile error) | Use `export type` / `import type` throughout (G-M1-06) |
| RK-08 | `noPropertyAccessFromIndexSignature` rejects record access by dot notation | Medium | Low | Use typed maps; the `sashes` type is explicit (§3.5) |
| RK-09 | The circular-import risk: component → catalogue → component | Low | High | Catalogue imports nothing from `app` or the component (G-M1-04) |
| RK-10 | The silent fallback now appears to be "handled" because a warning exists | Medium | Medium (false sense of safety) | Warning is not rendered; §6.4 documents the residual; closed in M2/M5 |
| RK-11 | Pressure to add hardware, pricing or validation types "while here" | High | High (scope creep) | §3.10 exclusions; AD-12 to AD-15; stop condition 10 |
| RK-12 | Build budget: catalogue data adds bytes to `main` | Low | Low | Recorded; no budget change (roadmap M9) |
| RK-13 | Object.freeze omitted, so a later write to a preset would be silent | Low | Medium | No writes exist (verified in archive); `readonly` types; Freebuff §9.8 item 5 |

---

## 11. Decisions and open items

The full register, including alternatives, the input-conflict table and deferred decisions, is in `p2-m1-architecture-decision-register.md`. The decisions that block implementation are:

- **AD-01** Scope: sliding-only (no new family literal beyond `sliding`).
- **AD-02** Identifier format: plain kebab-case, no namespace prefixes.
- **AD-03** Option wire value stays the display label in M1.
- **AD-06** `WindowConfiguration` omits hardware, accessories and catalogue version in M1.
- **AD-08** Family and model naming (`sliding`, `sliding-two-sash-v1`).
- **AD-09** Directory: `src/app/configurator/**`.
- **AD-10** Preset shapes moved unchanged.
- **AD-12 to AD-15** Pricing, validation, store and 3D extraction are excluded from M1.
- **AD-16** Shared test-helper consolidation deferred.
- **AD-24** Test placement under `src/app/configurator/**`.

---

## Appendix A — Source anchors used in this specification (475951b archive)

| Anchor | Verified content |
|---|---|
| `app.ts` 2 | `import { WindowPreview3dComponent }` |
| `app.ts` 4–9 | Dimension constants |
| `app.ts` 19–26 | Eight signals and defaults |
| `app.ts` 96–106 | `maxFrontSashPercent`, `maxBackSashPercent`, `estimatedPrice` |
| `app.ts` 159–188 | `validateDimension`, `clampFinite`, `clampSashOpen` |
| `app.html` 40–76 | Width and height inputs; `min`/`max`/`step` |
| `app.html` 80–106 | `#frameColor` and `#glassType` selects; `(change)` at 85, 101 |
| `app.html` 110–158 | Sash sliders and reset |
| `app.html` 170–205 | Preview markup; `data-frame`/`data-glass` at 175–176 |
| `app.html` 210–216 | `<app-window-preview-3d>` bindings |
| `app.html` 220–230 | Price block; `aria-live` at 225; `toFixed(2)` at 226 |
| `app.css` 272–276 | Frame variables and `--window-w`/`--window-h` fallbacks |
| `app.css` 361–402 | `data-frame` and `data-glass` selectors |
| Component 29, 37 | `WEBGL_RENDERER_FACTORY`, `SCENE_ENVIRONMENT_FACTORY` |
| Component 58–80 | `FrameMaterialPreset`, `GlassMaterialPreset` (module-private) |
| Component 84–89 | Dimension constants |
| Component 203–204 | Default frame and glass labels |
| Component 206–292 | `FRAME_PRESETS` (keys at 208, 225, 242, 259, 276) |
| Component 294–343 | `GLASS_PRESETS` (keys at 296, 308, 320, 332) |
| Component 437–442 | Inputs and sash models |
| Component 488–489 | `appliedFramePreset`, `appliedGlassPreset` |
| Component 737, 760, 772, 784 | Constructor `effect()` blocks |
| Component 954–1006 | `applyFrameColor` (identity check 960), `applyGlassType` (987) |
| Component 1898, 1905, 1954, 1966, 1973, 1997 | `clampMm`, `handleResize`, `resetSashPositions`, `clampUnit`, `setInteractiveSashOpen`, `syncSashOpenState` |
| Component 2563 | Alias export |
| `tsconfig.json` | `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `isolatedModules`, `importHelpers`, `target ES2022` |
| `tsconfig.app.json` | Includes `src/**/*.ts`; excludes `src/**/*.spec.ts`; `types: []` |
| `tsconfig.spec.json` | Includes `src/**/*.d.ts`, `src/**/*.spec.ts`; `types: ["vitest/globals"]` |
| `angular.json` | Initial 500 kB warning / 1 MB error; `anyComponentStyle` 4 kB / 8 kB |
| `package.json` | Angular `^22.3.0`, three `^0.187.0`, vitest `^5.0.0`, TypeScript `~6.0.2`; no `engines` field |
