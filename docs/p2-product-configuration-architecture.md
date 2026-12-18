# P2 Product Configuration Architecture

**Project:** WindowCraft 3D Configurator
**Branch (requested):** `feature/p2-architecture`
**Baseline (requested):** `933ea26`
**Status:** Architecture proposal. No source code has been changed.

## 0. Labels and evidence

Every statement is tagged:

- **[EXISTING]** Verified in the supplied source. File and symbol are cited.
- **[PROPOSED]** Recommended architecture for P2.
- **[ASSUMPTION]** Taken as true for planning, not verified.
- **[DECISION]** Needs your confirmation before implementation.

Line numbers refer to the supplied ZIP. The 3D component was reviewed by symbol and by section (constructor, initialisation, materials, geometry rebuild, geometry caches, sash logic, pointer handling, disposal). It was not reviewed line by line, so the description of its geometry builders is at method level.

---

## 1. Existing implementation

### 1.1 Stack and structure

| Item | Evidence |
|---|---|
| Angular `^22.3.0`, standalone components, signals | `package.json` dependencies; `app.ts` uses `signal`; the 3D component uses `input`, `model`, `viewChild`, `effect` |
| Three.js `^0.187.0`, `@types/three` `^0.187.0` | `package.json` |
| TypeScript `~6.0.2`, Vitest `^5.0.0`, jsdom `^31.0.0` | `package.json` |
| npm `10.9.9` | `package.json` `packageManager` field |
| Strict compiler options | `tsconfig.json`: `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `isolatedModules`, `importHelpers` |
| Routing is empty | `src/app/app.routes.ts` line 13: `export const routes: Routes = [];` |

The brief's "Node.js 22-compatible" claim is not confirmed by the ZIP. There is no `engines` field in `package.json`.

### 1.2 Product scope in the current code

**[EXISTING]** The application models one product: a two-panel sliding window with two overlapping sashes.

- `app.html` line 20 describes it as "a made-to-measure two-panel sliding window".
- The 3D component builds two sliding sashes, `sash-front` and `sash-back` (`rebuildWindowGeometry`, around lines 989–1121, calls `buildSlidingSash` for each). It also builds a meeting stile, top and bottom tracks, handles and a lock.
- Nothing in the source models a second product type. The only "fixed" element is cosmetic (see 1.6).

### 1.3 Configuration state

**[EXISTING]** Application state lives in `App` (`src/app/app.ts`) as private writable signals:

| Signal | Line | Notes |
|---|---|---|
| `_width` / `_height` | 19–20 | Validated millimetres, default 1200 × 1000 |
| `_widthInput` / `_heightInput` | 21–22 | Raw text the user typed |
| `_frameColor` | 23 | Plain string, default `'Anthracite'` |
| `_glassType` | 24 | Plain string, default `'Double Glazing'` |
| `_frontSashOpen` / `_backSashOpen` | 25–26 | Normalised 0–1 ratios |

Public getters and setters (lines 28–94) wrap these signals. The template binds to the getters.

Consequences:

- The configuration is not a single object. It cannot be read, copied, compared, validated or serialised as a unit.
- The configuration is not separated from the view. `App` holds state, validation, price calculation and presentation.

### 1.4 Dimension limits and validation

**[EXISTING]** Dimension limits are defined in three places:

1. `app.ts` lines 4–9: `DEFAULT_WIDTH_MM`, `MIN_WIDTH_MM`, `MAX_WIDTH_MM`, `DEFAULT_HEIGHT_MM`, `MIN_HEIGHT_MM`, `MAX_HEIGHT_MM` (1200/300/4000 and 1000/300/3000).
2. `window-preview-3d.component.ts` lines 86–89: the same six values, duplicated.
3. `app.html` lines 48–49 and 68–69: `min`/`max` attributes, and hint text at lines 56 and 76.

Validation rules:

- `App.validateDimension` (lines 151–163): trims input. An empty string returns the default. Otherwise `Number(trimmed)` goes through `clampFinite`.
- `App.clampFinite` (lines 165–171): non-finite values return the fallback. Finite values are clamped to `[min, max]`.
- `App.onWidthInput` / `onHeightInput` (lines 117–138) validate on every keystroke. `commitWidthInput` / `commitHeightInput` (lines 122–149) validate again on blur.
- The 3D component clamps again with `clampMm` (called from the constructor effect at line ~713 and from `rebuildWindowGeometry`).

### 1.5 Frame and glass options

**[EXISTING]** Option lists are duplicated between template and component:

| Option type | Template (`app.html`) | Component (`window-preview-3d.component.ts`) |
|---|---|---|
| Frame colours | Lines 87–91: Anthracite, White, Jet Black, Aluminium Grey, Golden Oak | `FRAME_PRESETS` lines 206–293, same five keys, each with material values |
| Glass types | Lines 103–106: Double Glazing, Triple Glazing, Laminated Safety Glass, Tinted Solar Glass | `GLASS_PRESETS` lines 294+, same four keys |

Unknown keys fall back silently to the defaults:

- `applyFrameColor` line 227: `FRAME_PRESETS.get(frameColor) ?? FRAME_PRESETS.get(DEFAULT_FRAME_COLOR)!`
- `applyGlassType` line 254: same pattern with `DEFAULT_GLASS_TYPE`.

Nothing reports the fallback. A typo in a future option would render with the wrong finish and no error.

Labels double as identifiers. `frameColor` and `glassType` are display strings used as keys. Renaming a label would silently break the 3D preview.

The app has no frame profile, finish, or glazing specification data (U-value, thickness, weight). The presets hold only render values (colour, metalness, roughness, clearcoat, opacity, reflectivity, env-map intensity).

### 1.6 Sash configuration and behaviour

**[EXISTING] Two-level state.** The application stores normalised ratios (`App._frontSashOpen`, `_backSashOpen`, lines 25–26). The 3D component has its own applied state (`appliedFrontOpen`, `appliedBackOpen`, lines 495–496), and it uses `model()` inputs `frontSashOpen` and `backSashOpen` (lines 441–442) bound two-way in `app.html` (lines 206–207).

**[EXISTING] Constraint, implemented twice:**

- `App.clampSashOpen(value, otherOpen)` (lines 173–180): each sash is clamped to `1 − other`.
- `WindowPreview3dComponent.syncSashOpenState` (around lines 1977–2017) resolves changes with a precedence rule:
  - If only the front value changed, the front is clamped against the existing back value.
  - If only the back value changed, the back is clamped against the existing front value.
  - If both changed, the front value is kept and the back is clamped against it.
- `setInteractiveSashOpen` (around line 1953) is used during pointer drags and clamps against the applied value of the other sash.

The two implementations are similar but not identical. The component's precedence rule is the one P1.7 behaviour depends on, so it should be treated as authoritative.

**[EXISTING] Travel.** `maxSashTravelM = max(0, trackSpan − sashWidth − SASH_HANDLE_CLEARANCE)` (line 128). `applySashPositions` (around line 2018) moves the groups along X.

**[EXISTING] Reset.** `App.resetSashes()` (lines 112–115) and the template button `#resetSashes` (`app.html` line 150). The component also has `resetSashPositions` (around line 1934).

**[EXISTING] Preserved by tests.** `window-preview-3d.component.spec.ts` covers:

- `'moves front and rear sashes independently on their groups with all attached hardware and zero geometry rebuilds'` (line 1915)
- `'preserves normalized sash openings across width resizes and keeps sashes inside updated jamb bounds'` (line 2103)
- `'drags hit sash via pointer raycast while locking OrbitControls …'` (line 2156)

### 1.7 Geometry construction and caching

**[EXISTING]** `rebuildWindowGeometry` (around lines 989–1121) clears the window group with `clearWindowAssembly` (around line 2345), then rebuilds the assembly from cached geometry.

Six cache slots (fields at lines 515–520):

| Slot | Keyed by | Builder |
|---|---|---|
| `staticGeometries` (7 entries) | none, built once | `ensureStaticGeometries`, line 1123 |
| `widthGeometryCache` (9) | `widthM` | `ensureWidthGeometries`, line 1175 |
| `heightGeometryCache` (9) | `heightM` | `ensureHeightGeometries`, line 1247 |
| `handleGeometryCache` (3) | handle height | `ensureHandleProfileGeometries`, line 1315 |
| `lockGeometryCache` (3) | lock height | `ensureLockProfileGeometries`, line 1349 |
| `paneGeometryCache` (1) | `widthM`, `heightM` | `ensurePaneGeometry`, line 1387 |

Replaced buckets are released through `releaseGeometries` (line 2356). Instanced meshes are tracked separately. Spec `'populates all six bounded geometry cache slots with 32 unique geometries on initial build'` (line 1398) and `'keeps live geometry count bounded at 32 across repeated dimension toggles …'` (line 1590) enforce the bound.

Geometry builders for the outer frame, tracks, meeting stile, sashes, handle and lock are methods at lines 1480–1880 (`buildOuterFrame`, `buildSlidingTracks`, `buildMeetingStile`, `buildSlidingSash`, `buildHandle`, `buildLockMechanism`). All construction constants are module-level (lines 92–203). They are product-specific: the tracks, interlock and meeting stile exist only for this two-sash family.

### 1.8 Three.js lifecycle

**[EXISTING]** Behaviour present in the component, and covered by spec:

- Renderer and environment are injectable: `WEBGL_RENDERER_FACTORY` (lines 29–35) and `SCENE_ENVIRONMENT_FACTORY` (lines 37–56).
- WebGL failure shows fallback copy (`window-preview-3d.component.html` line 11). The spec at line 333 covers this.
- Context loss and restore, visibility-based render pausing, IntersectionObserver gating, ResizeObserver, and full disposal (`dispose`, around line 2377).
- Inputs (`width`, `height`, `frameColor`, `glassType`, lines 437–440) are watched by four `effect`s in the constructor (lines 713–776).

### 1.9 Pricing

**[EXISTING]** `App.estimatedPrice` (`app.ts` lines 96–98): `this._width() * this._height() * 0.015`.

- The template formats it with `toFixed(2)` (`app.html` line 217).
- The note at lines 219–221 states the formula.
- `app.spec.ts` line 221 checks the same formula.

The source does not state a unit or currency for the result. The code has no currency code, no rounding policy beyond `toFixed(2)`, and no breakdown. Pricing is defined in the template and the `App` class, not in a service.

Floating-point note **[EXISTING behaviour, verified by exhaustive check]**: `toFixed(2)` on the binary result of `w × h × 0.015` rounds some exact half-cent ties down. Example: 301 × 301 mm displays `1359.01`, while exact half-up rounding of 1359.015 gives `1359.02`. P2 pricing must decide rounding explicitly (see the pricing document).

### 1.10 Persistence and serialisation

**[EXISTING]** None. A search of all non-spec sources found no `localStorage`, `sessionStorage`, `URLSearchParams`, or `JSON` use. Refreshing the page resets the configuration.

### 1.11 Current 2D preview

**[EXISTING]** `app.html` lines 162–197 render a CSS-only schematic: `.sash--fixed` (line 184) and `.sash--sliding` (line 188). It is driven by `width`, `height`, `frameColor`, `glassType` and CSS custom properties. It is not connected to sash state, so it does not show sash movement.

The 2D schematic is therefore a **second** visual representation of the window, separate from the 3D one, and it already disagrees with the 3D model (fixed panel versus two sliding sashes).

---

## 2. Problems to solve in P2

| # | Problem | Evidence |
|---|---|---|
| P-1 | No configuration object. State is spread across signals and getters. | §1.3 |
| P-2 | Dimension limits duplicated in `App` and the 3D component, and as HTML attributes | §1.4 |
| P-3 | Option lists duplicated between template and component, with label-as-key coupling | §1.5 |
| P-4 | Silent fallback for unknown options | §1.5 |
| P-5 | Sash constraint implemented twice with subtly different rules | §1.6 |
| P-6 | Validation, pricing and presentation sit in the root component | §1.3, §1.9 |
| P-7 | Geometry construction assumes one product family | §1.7 |
| P-8 | No serialisable configuration, so no save, restore, share, or quote record | §1.10 |
| P-9 | Two visual representations (2D schematic and 3D) that disagree on the product | §1.11 |

---

## 3. Proposed architecture

### 3.1 Layers

```
┌──────────────────────────────────────────────────────────────┐
│ UI (Angular)                                                 │
│  App shell · form controls · price panel · WindowPreview3d   │
└───────────────┬───────────────────────────┬──────────────────┘
                │ reads signals / commands   │ receives WindowRenderSpec
┌───────────────▼───────────────────┐  ┌────▼──────────────────────────┐
│ State (Angular service)           │  │ Rendering adapter (pure TS)   │
│  ConfiguratorStore                │  │  toRenderSpec(validatedConfig)│
│  configuration = signal           │  └───────────────────────────────┘
│  validation  = computed           │
│  pricing     = computed           │
│  renderSpec  = computed           │
└───────┬─────────────────┬─────────┘
        │                 │
┌───────▼───────┐  ┌──────▼─────────────────────────────┐
│ Validation     │  │ Pricing engine (pure TS)           │
│ (pure TS)      │  │ price(validated, catalogue, book)  │
└───────┬───────┘  └──────┬─────────────────────────────┘
        │                 │
┌───────▼─────────────────▼─────────────────────────────┐
│ Domain + catalogue data (pure TS, versioned)          │
│  product models · option catalogue · rule sets        │
│  ConfigurationSchema · ids · types                    │
└───────────────────────────────────────────────────────┘
```

Rules:

- The domain and catalogue layer imports nothing from Angular or Three.js.
- Validation and pricing import only the domain layer. They never import rendering code.
- The renderer imports only `WindowRenderSpec` (a plain type) and the catalogue's render values. It never reads the store.
- `App` becomes a thin shell that delegates to the store. It keeps its existing public getters during migration.

### 3.2 Responsibilities

| Responsibility | Owner in P2 | Today |
|---|---|---|
| Product definitions, option catalogue | `configurator/catalogue` (new, pure data) | Spread across `app.html` and component presets |
| Configuration shape and ids | `configurator/domain` (new) | Implicit in `App` signals |
| Dimension limits and rules | `configurator/catalogue` + `validation` (new) | `App` constants, component constants, HTML attributes |
| Validation | `configurator/validation` (new, pure) | `App.validateDimension`, `clampFinite`, `clampSashOpen` |
| Sash normalisation | `configurator/domain/sash.ts` (new, pure), used by store and renderer | Two implementations |
| Pricing | `configurator/pricing` (new, pure) | `App.estimatedPrice` |
| Serialisation | `configurator/serialization` (new, pure) | None |
| Render mapping | `configurator/rendering` (new, pure adapter) | Implicit in component inputs |
| Geometry and materials | `window-preview-3d` (unchanged location in P2 start) | Component |
| Pointer drag, camera, WebGL lifecycle | `window-preview-3d` (stays) | Component |

---

## 4. Domain model

### 4.1 Product families and models

Separate **family** (how a product behaves: sliding, fixed, casement) from **model** (a specific product definition inside a family). Each model owns its geometry builder, rule set, dimension limits and option subset.

```ts
export type ProductFamilyId = 'sliding';           // extend later: 'fixed', 'casement', ...
export type ProductModelId = 'sliding-two-sash-v1'; // the only model in P2 M1

export interface ProductModelDefinition {
  readonly id: ProductModelId;
  readonly family: ProductFamilyId;
  readonly label: string;
  readonly catalogueVersion: string;
  readonly dimensionLimits: DimensionLimits;
  readonly sashes: readonly SashDefinition[];
  readonly allowedFrameFinishIds: readonly string[];
  readonly allowedGlazingIds: readonly string[];
  readonly allowedHardwareIds: readonly string[];
  readonly allowedAccessoryIds: readonly string[];
  readonly rules: readonly ConfigurationRule[];
}
```

**[Trade-off]** Model-level data (limits, option subsets, rules) lives in data, but geometry builders stay in TypeScript. Geometry cannot be data-driven without a large generic CAD layer, which is premature. A model is therefore a data record plus a registered renderer. The renderer is chosen by `id`.

### 4.2 Dimensions and validation

```ts
export interface DimensionLimits {
  readonly widthMm: { readonly min: number; readonly max: number; readonly defaultValue: number; readonly stepMm: number };
  readonly heightMm: { readonly min: number; readonly max: number; readonly defaultValue: number; readonly stepMm: number };
}

export const SLIDING_TWO_SASH_V1_LIMITS: DimensionLimits = {
  widthMm:  { min: 300, max: 4000, defaultValue: 1200, stepMm: 10 },
  heightMm: { min: 300, max: 3000, defaultValue: 1000, stepMm: 10 },
};
```

The values above are the current application values **[EXISTING]**, moved into data. They are not engineering limits. Real manufacturing limits (minimum sash size, maximum weight per sash, deflection limits) are not in the source and must come from the manufacturer. **[DECISION D-2]**

Validation is split by stage:

1. **Input parsing** (UI layer): text → number or `null`. Parsing errors are shown inline.
2. **Domain validation** (pure): finite, integer-or-step-aligned, within limits, and passes model rules. Returns issues, never silently clamps.
3. **Renderer defensive clamp** (component): retained as a last line of defence, not as the source of truth.

Replacing silent clamping with reported issues changes behaviour. The UI must still show the current clamped value to preserve today's experience, so the UI converts `error` issues into a clamped value plus a message. **[PROPOSED]**

### 4.3 Frame profiles and finishes

Separate the **profile** (physical extrusion: depth, sightline, chamber count) from the **finish** (colour and surface: what the user chooses in the existing "Frame colour" select).

```ts
export interface FrameProfileDefinition {
  readonly id: string;               // e.g. 'sliding-profile-std'
  readonly label: string;
  readonly frameDepthMm?: number;    // unknown, see §8
  readonly chambers?: number;        // unknown, see §8
  readonly manufacturerRef?: string; // optional catalogue reference
}

export interface FrameFinishDefinition {
  readonly id: string;               // 'anthracite'
  readonly label: string;            // 'Anthracite' (today's display string)
  readonly renderPreset: FrameRenderPreset;  // migrated from FRAME_PRESETS
  readonly surcharge?: PriceReference;       // see pricing document
}
```

Migration of `FRAME_PRESETS` (component lines 206–293): the values move into `renderPreset` unchanged. The component keeps reading them, now from catalogue data. Keys become stable ids; labels are display text only.

**[ASSUMPTION]** The five existing finishes are finishes, not profiles. The source does not describe any profile geometry variants, so one profile is assumed for P2 M1.

### 4.4 Glazing

```ts
export interface GlazingDefinition {
  readonly id: string;               // 'double-glazing'
  readonly label: string;            // 'Double Glazing'
  readonly renderPreset: GlassRenderPreset;  // migrated from GLASS_PRESETS
  readonly specification?: GlazingSpecification; // unknown in source
}

export interface GlazingSpecification {
  readonly panes: number;
  readonly unitThicknessMm?: number;
  readonly uValue?: number;          // to be supplied by manufacturer
  readonly soundReductionDb?: number;
  readonly safetyClass?: string;
}
```

The source has no glazing specification fields. `specification` is optional and must stay empty until a manufacturer provides values. **[DECISION D-5]** This is why §1.5 notes that presets contain render values only.

Glazing has two effects that P2 must keep separate:

- **Visual:** `renderPreset` feeds the glass material.
- **Commercial:** the price book (see pricing document).

Glazing also constrains hardware in real products, but the source has no such data, so no compatibility rule is proposed for it yet.

### 4.5 Sash configurations

Today a sash has an open ratio and an implicit role. The domain should describe sashes as data, so that a fixed panel can be added later without touching the sliding logic.

```ts
export type SashRole = 'sliding' | 'fixed';
export type SashId = 'front' | 'rear';   // see naming note below

export interface SashDefinition {
  readonly id: SashId;
  readonly role: SashRole;
  readonly track: 'inner' | 'outer';
}

export interface SashState {
  readonly openRatio: number;   // 0..1, normalised
}
```

**Naming.** The UI label is "Rear sash opening" (`app.html` line 130), the state is `backSashOpen` (`app.ts` line 26), and the 3D code uses `back` in `sash-back`. **[PROPOSED]** Use `rear` in the domain and map to `back` at the renderer boundary. **[DECISION D-6]** confirms the naming.

**Sash normalisation** moves to a single pure function, which the store and the renderer both use. It must reproduce the component's precedence rule (§1.6):

```ts
export function resolveSashOpenRatios(
  current: { readonly front: number; readonly rear: number },
  requested: { readonly front: number; readonly rear: number },
  changed: 'front' | 'rear' | 'both',
): { readonly front: number; readonly rear: number } {
  // Port of WindowPreview3dComponent.syncSashOpenState precedence:
  //  front-only change → clamp front against current rear
  //  rear-only change  → clamp rear against current front
  //  both              → keep front, clamp rear against front
  // Non-finite input → 0. Output always satisfies front + rear <= 1.
  // Implementation omitted in this document; to be specified by tests first.
  throw new Error('specification only');
}
```

During a pointer drag, the renderer owns the value and emits it through `model()`. The store applies `resolveSashOpenRatios` to committed values. **[PROPOSED]** Throttling is not needed initially because the store updates are signal writes, but the drag path must be covered by the P1.7 drag spec before the function is extracted.

**Future role.** A fixed panel is modelled as a sash with `role: 'fixed'` and `openRatio` fixed at 0. The 2D schematic already shows a fixed panel, so this matches an existing visual.

### 4.6 Hardware and accessories

Hardware and accessories are separate kinds of option:

| Kind | Meaning | Example (illustrative only) | Source support today |
|---|---|---|---|
| Hardware | Built into a sash or frame, usually priced per unit, may change geometry | handle, lock | Built in 3D: `buildHandle` (line 1791), `buildLockMechanism` (line 1837). Not user-selectable. |
| Accessory | Optional extra, may or may not affect geometry | blind, insect screen | None in source |

```ts
export interface HardwareDefinition {
  readonly id: string;
  readonly label: string;
  readonly kind: 'handle' | 'lock' | 'other';
  readonly appliesTo: readonly SashId[];
  readonly renderVisible: boolean;     // whether the 3D model shows it
  readonly quantityRule: 'per-sash' | 'per-window' | 'fixed';
}

export interface AccessoryDefinition {
  readonly id: string;
  readonly label: string;
  readonly affectsGeometry: boolean;
}
```

Today the 3D model always shows a handle and lock on the sliding sash. **[PROPOSED]** Keep that as the default for `sliding-two-sash-v1` and expose `renderVisible` only when the user can choose it.

### 4.7 Compatibility and constraint rules

Rules are data-backed predicates over a configuration. Each has a stable id, a severity, a message key and a scope.

```ts
export interface ConfigurationRule {
  readonly id: string;                 // e.g. 'sash.open-sum-le-1'
  readonly severity: 'error' | 'warning';
  readonly message: string;
  readonly check: (config: WindowConfiguration, model: ProductModelDefinition) => boolean;
}
```

Examples of rules the source already enforces or implies:

| Rule id | Severity | Source |
|---|---|---|
| `dimension.width-in-range` | error | `App.validateDimension` |
| `dimension.height-in-range` | error | `App.validateDimension` |
| `sash.open-sum-le-1` | error | `App.clampSashOpen`, `syncSashOpenState` |
| `sash.open-in-unit-range` | error | `clampUnit` (component, around line 1946) |

Rules that are **not** in the source and need manufacturer input (each is a decision, not a feature):

- Maximum sash weight versus width and height.
- Minimum sash width for a given hardware set.
- Glazing thickness versus frame profile.
- Hardware availability per finish or glazing.

Rules must be data-driven and testable without Angular. Each rule returns a boolean; the validator collects `ValidationIssue`s.

```ts
export interface ValidationIssue {
  readonly ruleId: string;
  readonly severity: 'error' | 'warning';
  readonly path: string;               // e.g. 'dimensionsMm.widthMm'
  readonly message: string;
}

export interface ValidationResult {
  readonly valid: boolean;             // true when no 'error' issues
  readonly issues: readonly ValidationIssue[];
}
```

Validation should be a pure function: `validateConfiguration(config, model): ValidationResult`. Pricing consumes only a configuration that has passed validation, expressed by a branded type:

```ts
export type ValidatedConfiguration = WindowConfiguration & { readonly __validated: unique symbol };
```

### 4.8 The configuration object

```ts
export interface WindowConfiguration {
  readonly schemaVersion: 1;
  readonly productModelId: ProductModelId;
  readonly dimensionsMm: { readonly widthMm: number; readonly heightMm: number };
  readonly frameFinishId: string;
  readonly glazingId: string;
  readonly sashes: { readonly front: SashState; readonly rear: SashState };
  readonly hardwareIds: readonly string[];
  readonly accessoryIds: readonly string[];
}
```

Design notes:

- **Serialisable.** Plain data, no class instances, no functions, no Three.js types.
- **Ids, not labels.** Only stable ids are stored. Labels come from the catalogue.
- **Explicit keys.** Named `front` and `rear` fields instead of an index-signature map. This suits `noPropertyAccessFromIndexSignature`.
- **Immutable.** Updates produce new objects, so `computed()` can detect changes cheaply.

---

## 5. Configuration state management

### 5.1 Options considered

| Option | Pros | Cons |
|---|---|---|
| A. Keep state in `App`, add helper functions | No new files, minimal change | Keeps P-1 and P-6; `App` grows |
| **B. Angular service store with signals and pure functions (recommended)** | Matches the existing signal style; no new dependency; core testable without Angular | Requires discipline to keep the service thin |
| C. NgRx or another state library | Devtools, time-travel | Heavy for a single screen; new dependency; not justified by current scope |
| D. Backend-held configuration | Shareable, auditable | Premature; the source has no server, API or persistence requirement |

**Recommendation: B.**

### 5.2 Store shape

```ts
@Injectable({ providedIn: 'root' })
export class ConfiguratorStore {
  private readonly _configuration = signal<WindowConfiguration>(defaultConfiguration());
  readonly configuration = this._configuration.asReadonly();

  readonly validation = computed(() => validateConfiguration(this._configuration(), activeModel()));
  readonly pricing = computed(() => {
    const v = this.validation();
    return v.valid ? priceConfiguration(/* validated */) : null;
  });
  readonly renderSpec = computed(() => toRenderSpec(this._configuration()));

  setDimension(axis: 'width' | 'height', valueMm: number): void { /* ... */ }
  setSashOpen(sash: SashId, ratio: number): void { /* uses resolveSashOpenRatios */ }
  setFrameFinish(id: string): void { /* ... */ }
  setGlazing(id: string): void { /* ... */ }
  resetSashes(): void { /* ... */ }
  restore(serialised: unknown): RestoreResult { /* see §6 */ }
}
```

**Important.** Keep `App`'s typed text buffer (`_widthInput`, `_heightInput`) in the UI layer. Raw text is not configuration. Today the raw text is stored in `App` (lines 21–22), which is correct; keep it there.

### 5.3 Where raw input and validated values meet

| Concern | Layer | Example |
|---|---|---|
| Text in the box while typing | UI (component state) | `"12"` while the user types `"1200"` |
| Parsed, validated width | Store | `1200` |
| Clamped value shown after blur | UI reads store issues | Typed `5000` → shown `4000` with message |

This preserves today's behaviour: validation on input and commit, with the same fallback values **[EXISTING]**.

### 5.4 Relationship to the 3D component

The 3D component keeps its inputs (`width`, `height`, `frameColor`, `glassType`) and its two-way sash `model()`s during migration. In P2 M4 the inputs are replaced by one input, `renderSpec`. Until then, `App` passes the same values as today.

---

## 6. Serialisation and restoration

### 6.1 Format

```json
{
  "schemaVersion": 1,
  "productModelId": "sliding-two-sash-v1",
  "catalogueVersion": "2026.12.0",
  "dimensionsMm": { "widthMm": 1200, "heightMm": 1000 },
  "frameFinishId": "anthracite",
  "glazingId": "double-glazing",
  "sashes": { "front": { "openRatio": 0.25 }, "rear": { "openRatio": 0 } },
  "hardwareIds": [],
  "accessoryIds": []
}
```

Example values only. The `catalogueVersion` is a placeholder string, not a real catalogue release.

### 6.2 Rules

1. Store `schemaVersion` and `catalogueVersion` in every export.
2. On restore, run a migration chain from the stored version to the current one. Version 1 needs no migrations.
3. Validate the restored configuration with the same validator used for user input.
4. Replace unknown ids with the model default **and report each replacement**. Today's fallback is silent (§1.5). The restore result lists what changed.
5. Clamp dimensions only through the reporting path in §4.2.
6. Never execute or evaluate stored content. Serialised data is data.

```ts
export interface RestoreResult {
  readonly configuration: WindowConfiguration;
  readonly replacements: readonly { readonly path: string; readonly from: unknown; readonly to: unknown }[];
  readonly issues: readonly ValidationIssue[];
}
```

### 6.3 Where it is stored

Persistence is **not** part of the architecture decision. It is a product decision with trade-offs:

| Option | Survives reload | Shareable | Cost |
|---|---|---|---|
| None (today) | No | No | None |
| Export/import JSON file | Yes (user file) | Yes, manually | Low |
| URL hash | Yes | Yes | Low; URL length limits |
| `localStorage` | Per browser | No | Low; must handle unavailability |
| Backend | Yes | Yes | High; out of scope unless justified |

**[PROPOSED]** Build the serialisation module in P2 but ship only export/import first. **[DECISION D-7]**

---

## 7. How configuration reaches the renderer

### 7.1 The render specification

The renderer receives a plain object, not the configuration.

```ts
export interface WindowRenderSpec {
  readonly productModelId: ProductModelId;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly frameFinishId: string;     // key into FRAME_PRESETS (migrated to catalogue)
  readonly glazingId: string;         // key into GLASS_PRESETS (migrated to catalogue)
  readonly sashOpen: { readonly front: number; readonly back: number }; // renderer naming
  readonly hardwareVisible: { readonly handles: boolean; readonly lock: boolean };
}
```

`toRenderSpec(config)` is a pure function. Its tests need no WebGL.

### 7.2 Why not pass the configuration directly

- The renderer would depend on domain types it does not need.
- Pricing-only fields (surcharges, price book ids) would leak into the renderer.
- A separate spec gives a stable contract while the domain evolves.

Cost: one mapping function to maintain, and two sash naming conventions to translate. Accepted.

### 7.3 What the renderer keeps

Stays in `window-preview-3d` in P2 **[PROPOSED]**:

- Geometry builders, geometry caches, materials application
- Camera framing, OrbitControls, damping and visibility gating
- Pointer raycasting and sash drag
- WebGL context loss and restore, and disposal

Moving the geometry builders out is a possible later step. It is not required for P2 and carries regression risk to the caching behaviour the specs protect (§1.7). **[DECISION D-8]**

---

## 8. Configuration-driven versus component-owned

| Concern | Configuration-driven (data) | Stays in Three.js component | Notes |
|---|---|---|---|
| Width, height values and limits | Yes | Consumes values only | Limits move to catalogue |
| Frame finish selection | Yes (id) | Maps id to render preset | Presets stay in catalogue |
| Frame finish appearance (colour, metalness, etc.) | Data (render preset) | Applies to material | Values unchanged |
| Glazing selection | Yes (id) | Maps id to glass preset | |
| Glazing physical specification | Data, optional | No | Unknown until supplied |
| Sash open ratios | Yes (state) | Applies to groups; drag handling | Shared normalisation function |
| Sash travel limits | No | Yes (`maxSashTravelM`) | Derived from geometry |
| Sash count and roles | Yes (model definition) | Builds the sashes | Only one builder in P2 |
| Handle and lock presence | Yes (where selectable) | Builds them | Always on in P2 M1 |
| Geometry dimensions (profile sizes, bead sizes) | No | Yes (module constants) | Product-specific today |
| Cameras, lights, environment, background | No | Yes | Presentation only |
| Validation rules | Yes (data + predicates) | No | Pure TS |
| Pricing | Yes (price book) | No | Pure TS |
| WebGL lifecycle, pointer handling | No | Yes | Unchanged |

Rule of thumb: **if changing it changes a price, a validation result, or what a customer orders, it is data. If changing it only changes how the window looks on screen, it is renderer code.**

---

## 9. Trade-offs

1. **Pure functions versus classes.** Pure functions are easier to test and to port. The cost is that cross-cutting concerns (such as "which model is active") must be passed explicitly. Accepted.
2. **Data-driven models versus code-driven models.** Data is easier to extend and audit. Geometry is code. A hybrid (data record plus registered builder) is the smallest design that works. Accepted.
3. **Reporting validation versus clamping.** Reporting is more honest and supports manufacturer rules. It needs UI work to keep today's clamp-on-blur behaviour. Accepted.
4. **One render spec versus many inputs.** One spec gives a single contract and fewer bindings. Changing the spec touches the renderer. Accepted.
5. **Keeping geometry in the component.** Avoids regressions to protected caching behaviour. Leaves the component large. Accepted for P2, revisit after P2.
6. **Duplicate-looking naming (`front`/`rear` versus `front`/`back`).** A mapping at the renderer boundary is cheaper than renaming working geometry code. Accepted.

---

## 10. Assumptions, decisions and missing information

### 10.1 Assumptions

- **A-1** [ASSUMPTION] `sliding-two-sash-v1` is the only product model needed for P2 M1–M5.
- **A-2** [ASSUMPTION] The five frame finishes and four glazing types are the complete P2 option set until the user supplies more.
- **A-3** [ASSUMPTION] One frame profile applies to every finish.
- **A-4** [ASSUMPTION] The current dimension ranges are product-wide, not per finish or glazing.
- **A-5** [ASSUMPTION] Handle and lock are always present on the sliding sash.

### 10.2 Decisions requiring your approval

| ID | Decision | Recommendation |
|---|---|---|
| D-1 | Is P2 one product family (sliding), or should fixed and other families be designed in now? | Design the seams now (family and role fields); build only sliding |
| D-2 | Source of real dimension limits and per-model rules (minimum sash size, weight, deflection) | Obtain from manufacturer before M2 |
| D-3 | Is the 2D CSS schematic kept, and should it reflect the 3D model (sash movement, fixed panel)? | Keep it as a schematic; align its labelling only |
| D-4 | Are user-selectable hardware and accessories in P2 scope? | Data model now; UI in a later milestone |
| D-5 | Are glazing physical specifications (U-value etc.) needed for P2, and from which source? | Leave optional; do not invent values |
| D-6 | Naming convention for sashes: `front`/`rear` in the domain, `back` in the renderer? | Yes, as proposed |
| D-7 | Persistence: none, export/import, URL hash, or `localStorage`? | Export/import first |
| D-8 | Move geometry builders out of the component in P2, or later? | Later |
| D-9 | Are the P1.6 and P1.7 documents and history available so the regression baseline can be confirmed? | Yes; see §10.3 |

### 10.3 Missing project information

These items prevent a confident recommendation:

1. **P1.6 and P1.7 documentation and commit history.** The brief asks to preserve them, but the ZIP contains only current source. The regression surface here is the behaviour covered by the existing specs.
2. **`tsconfig.app.json` and `tsconfig.spec.json`.** Not supplied. The brief forbids assuming their contents, so test include patterns and compiler settings for the app build are unknown.
3. **`package-lock.json`.** Not supplied. Exact resolved versions are unverified.
4. **`public/` folder.** `angular.json` references it as an assets input, but the ZIP does not contain it.
5. **Git metadata.** The ZIP is not a git repository, so branch `feature/p2-architecture` and baseline `933ea26` could not be checked.
6. **Test and build results.** No dependencies were installed, so no tests or builds were run. Claims about test coverage are based on test names and structure only.
7. **Manufacturer data.** Real dimension limits, profile specifications, glazing values, hardware and prices are all absent. None have been invented in this document.
8. **Market and regulatory context.** Currency, units of pricing, and any product standards are not stated in the source.
9. **CSS.** `app.css` and the component stylesheet were not analysed in detail, because they do not affect this architecture.
