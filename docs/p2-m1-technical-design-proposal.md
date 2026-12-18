# WindowCraft 3D Configurator — P2 M1 Technical Design Proposal

- **Document Status:** Provisional Design Preparation (Read-Only Exercise — Not Approved for Implementation Yet)
- **Date:** 2026-12-06
- **Working Directory:** `C:\Users\sovan\Downloads\Code\windowcraft-ai1`
- **Branch:** `feature/p17-code-review`
- **Baseline Commit (`HEAD`):** `475951beb55ea1842b17a15744cc69577d7bbc7d` (`Complete P1.7.1 sash interaction and accessibility fixes`)
- **Predecessor Gate:** P2 M0 (Characterization Tests & Environment Baseline) must be completed and approved before any M1 code changes begin.

> [!IMPORTANT]
> **Reconciliation Scope & Limitation:** In `C:\Users\sovan\Downloads\Code\windowcraft-ai1\docs`, only [p17-independent-code-review.md](file:///C:/Users/sovan/Downloads/Code/windowcraft-ai1/docs/p17-independent-code-review.md) and [p2-m0-technical-readiness.md](file:///C:/Users/sovan/Downloads/Code/windowcraft-ai1/docs/p2-m0-technical-readiness.md) exist. Claude's revised P2 M0 specification and any separate P2 M1 architecture documents are **not present in this worktree** and therefore could not be cross-referenced. This proposal reconciles directly with the verified `475951b` codebase and the two existing `docs/` reports, and all architectural decisions below remain **provisional** until M0 completes and M1 design is approved.

---

## 1. Existing Functionality vs. Proposed Future Functionality

To prevent scope confusion during M0 and M1 reviews, every capability in this document is categorized as either **Existing (`475951b`)** or **Proposed (M1+)**.

| Area | Existing Behaviour (`475951b`) | Proposed P2 M1 Architecture |
|---|---|---|
| **Product Scope** | Single product: two-panel sliding window (`App` + `WindowPreview3dComponent`) | Declarative catalogue supporting `sliding-window-2p` now, extensible to casement, fixed, sliding door, hinged door, and multi-panel systems |
| **Identifiers** | Display labels double as keys (`'Anthracite'`, `'Double Glazing'`, `'Golden Oak'`) across TS, HTML, and CSS | Immutable kebab-case/namespaced IDs (`'finish.anthracite'`, `'glass.double-glazing'`) decoupled from display labels, with legacy-label compatibility adapters |
| **Validation & Constraints** | Duplicated across `App` (`validateDimension`, `clampFinite`, `clampSashOpen`) and `WindowPreview3dComponent` (`clampMm`, `clampUnit`, `syncSashOpenState`) | Pure, framework-free `src/app/domain/` validation & constraint engine shared by state store and 3D preview |
| **Pricing** | Inline getter `App.estimatedPrice` = `width * height * 0.015` (ignores finish, glass, hardware, accessories) | Pure `PriceCalculator` in `src/app/domain/` preserving exact `width * height * 0.015` default pricing for `sliding-window-2p` while supporting typed pricing rules and breakdowns |
| **Hardware & Accessories** | Fixed architectural pull handles + central cam lock + keeper built unconditionally in 3D | Typed `HardwareOption` and `AccessoryOption` selections in domain configuration & catalogue (defaulting to P1.7.1 standard pull-handle + cam-lock set) |
| **State Ownership** | `App` component holds 8 private `signal()` fields directly; `WindowPreview3dComponent` mirrors inputs/models | Injectable `ConfiguratorStore` (or `App` facade backed by domain state) as single source of truth; `App` preserves public API for M0 tests |
| **3D Rendering** | Monolithic 2,563-line `WindowPreview3dComponent` owning lifecycle, materials, geometry cache, assembly builders, and pointer drag | Thin Angular shell + extracted Three.js lifecycle/cache/interaction collaborators + family-keyed `WindowAssemblyBuilder` strategy |
| **2D Preview** | Static CSS schematic in `app.html` (`data-frame`, `data-glass` selectors in `app.css`) | Initially preserved with legacy label attributes; later driven by catalogue CSS tokens and configuration state |

---

## 2. Analysis of Existing `App` State, Three.js Inputs & Duplicated Rules

### 2.1 Existing `App` Configuration State (`src/app/app.ts`)

`App` (`src/app/app.ts#L18-L189`) currently owns all UI and domain state directly via 8 Angular `signal()` fields:

| Signal / Public Member | Type | Default | Role in `475951b` |
|---|---|---|---|
| `_width` / `width` | `number` | `1200` | Validated width in mm (`300..4000`); setter clamps via `clampFinite` and syncs `_widthInput` |
| `_height` / `height` | `number` | `1000` | Validated height in mm (`300..3000`); setter clamps via `clampFinite` and syncs `_heightInput` |
| `_widthInput` / `widthInput` | `string` | `'1200'` | Uncommitted text buffer for `#width` `<input>` until `blur` (`commitWidthInput()`) |
| `_heightInput` / `heightInput` | `string` | `'1000'` | Uncommitted text buffer for `#height` `<input>` until `blur` (`commitHeightInput()`) |
| `_frameColor` / `frameColor` | `string` | `'Anthracite'` | Display-label key bound directly to `<select id="frameColor">` and `[attr.data-frame]` |
| `_glassType` / `glassType` | `string` | `'Double Glazing'` | Display-label key bound directly to `<select id="glassType">` and `[attr.data-glass]` |
| `_frontSashOpen` / `frontSashOpen` | `number` | `0` | Normalized `[0, 1]` opening fraction; clamped against `_backSashOpen` via `clampSashOpen` |
| `_backSashOpen` / `backSashOpen` | `number` | `0` | Normalized `[0, 1]` opening fraction; clamped against `_frontSashOpen` via `clampSashOpen` |
| `frontSashPercent` / `backSashPercent` | `number` (derived) | `0` | Rounded integer `%` (`backSashPercent` capped at `100 - frontSashPercent`) |
| `maxFrontSashPercent` / `maxBackSashPercent` | `number` (derived) | `100` | Coupled slider `max` and `aria-valuemax` limits (`100 - opposingPercent`) |
| `estimatedPrice` | `number` (derived) | `18000` | `this._width() * this._height() * 0.015` |

### 2.2 Existing `WindowPreview3dComponent` Inputs & Models (`src/app/window-preview-3d/window-preview-3d.component.ts`)

`WindowPreview3dComponent` (`L436-L450`) exposes:
- `width = input<number>(1200)` — independently clamped via `clampMm` (`300..4000`)
- `height = input<number>(1000)` — independently clamped via `clampMm` (`300..3000`)
- `frameColor = input<string>('Anthracite')` — looked up in `FRAME_PRESETS` (`ReadonlyMap<string, FrameMaterialPreset>`) with fallback to `'Anthracite'`
- `glassType = input<string>('Double Glazing')` — looked up in `GLASS_PRESETS` (`ReadonlyMap<string, GlassMaterialPreset>`) with fallback to `'Double Glazing'`
- `frontSashOpen = model<number>(0)` — two-way model synchronized via `syncSashOpenState` + `untracked()`
- `backSashOpen = model<number>(0)` — two-way model synchronized via `syncSashOpenState` + `untracked()`
- `protected readonly unavailable = signal(false)` — WebGL fallback UI flag

### 2.3 Duplicated Constants & Configuration Rules Inventory

Inspection of `app.ts`, `app.html`, `app.css`, and `window-preview-3d.component.ts` reveals **7 concrete duplications** that M1 must unify:

| Rule / Constant | Locations in `475951b` | Divergence / Maintenance Risk |
|---|---|---|
| **Dimension Defaults & Bounds** (`1200`, `1000`, `300..4000`, `300..3000`) | `app.ts#L4-L9`, `window-preview-3d.component.ts#L84-L89`, `app.html#L48-L76` (`min`/`max`/hint), `app.css#L275-L276` (`--window-w`/`--window-h` CSS fallbacks) | Changing bounds for a new product family (e.g. a 2200 mm door height or 6000 mm multi-panel) requires editing 4 places |
| **Dimension Clamping (`clampFinite` / `clampMm`)** | `app.ts#L173-L179` (`clampFinite`), `window-preview-3d.component.ts#L1898-L1903` (`clampMm`) | Identical logic duplicated; `validateDimension` whitespace handling (`''` -> default) exists only in `app.ts#L159-L171` |
| **Frame Finishes (IDs, Labels & Hex Colors)** | `app.ts#L23`, `app.html#L87-L91`, `app.css#L272,L362-L385`, `window-preview-3d.component.ts#L203,L206-L292` | Display labels (`'Golden Oak'`) act as TS keys, `<option>` values, and `[data-frame="..."]` CSS selectors simultaneously |
| **Glass Types (IDs, Labels & Visuals)** | `app.ts#L24`, `app.html#L103-L106`, `app.css#L274,L388-L402`, `window-preview-3d.component.ts#L204,L294-L343` | Same triplication across TS, HTML, and CSS; impossible to localize labels without breaking 3D presets and 2D CSS |
| **Sash Simplex Constraint (`front + back <= 1`)** | `app.ts#L77-L118,L181-L188` (`clampSashOpen`), `window-preview-3d.component.ts#L1966-L2036` (`clampUnit`, `setInteractiveSashOpen`, `syncSashOpenState`) | Duplicated coupled clamping with different rounding/deadbands (`Math.round` % in `App` vs `1e-6` epsilon in 3D) |
| **Pricing Formula & Description** | `app.ts#L104-L106` (`width * height * 0.015`), `app.html#L5,L229` (hardcoded formula text in UI note) | Adding finish/glass/hardware price modifiers would leave the hardcoded UI formula note stale |
| **Sash Topology (2D vs 3D)** | `app.html#L193-L200` / `app.css#L296-L359` (`.sash--fixed` + `.sash--sliding`), `window-preview-3d.component.ts#L1104-L1140` (dual sliding sashes) | 2D CSS preview hardcodes 1 fixed + 1 sliding sash and ignores sash opening state |

---

## 3. Stable Identifier Strategy

All domain entities use **immutable, ASCII, kebab-case/dot-namespaced identifiers** independent of UI display labels, CSS classes, or locale strings.

| Entity Kind | Proposed Stable ID Examples | Existing `475951b` Display Label | Notes |
|---|---|---|---|
| **Product Family** | `'sliding-window'`, `'casement-window'`, `'fixed-window'`, `'sliding-door'`, `'hinged-door'`, `'multi-panel-system'` | *(implicit two-panel slider)* | Discriminant for family-specific rules & 3D assembly builders |
| **Catalogue Product** | `'prod.sliding-window-2p'`, `'prod.casement-1s'`, `'prod.fixed-picture'`, `'prod.sliding-door-2p'`, `'prod.hinged-door-1l'`, `'prod.multi-slide-4p'` | `'Two-panel sliding window'` | References a `ProductFamilyId` with product-specific defaults & bounds |
| **Frame Finish** | `'finish.anthracite'`, `'finish.white'`, `'finish.jet-black'`, `'finish.aluminium-grey'`, `'finish.golden-oak'` | `'Anthracite'`, `'White'`, `'Jet Black'`, `'Aluminium Grey'`, `'Golden Oak'` | Maps to PBR preset + 2D CSS variables + i18n label |
| **Glass Type** | `'glass.double-glazing'`, `'glass.triple-glazing'`, `'glass.laminated-safety'`, `'glass.tinted-solar'` | `'Double Glazing'`, `'Triple Glazing'`, `'Laminated Safety Glass'`, `'Tinted Solar Glass'` | Maps to PBR optical preset + thickness/pricing metadata |
| **Hardware Option** | `'hw.pull-handle-architectural'`, `'hw.cam-lock-central'`, `'hw.espagnolette-handle'`, `'hw.multipoint-lever'`, `'hw.flush-pull-heavy'` | *(implicit pull handle & cam lock)* | Grouped by `HardwareSlot` (`'handle'`, `'lock'`, `'hinge'`, `'threshold'`) |
| **Accessory** | `'acc.trickle-vent'`, `'acc.insect-screen-sliding'`, `'acc.child-restrictor'`, `'acc.external-cill-150'` | *(none in P1)* | Optional add-ons with compatibility predicates |
| **Constraint Rule** | `'rule.dim.width-range'`, `'rule.dim.height-range'`, `'rule.sash.coupled-track-sum'`, `'rule.aspect.max-ratio'` | *(inline checks)* | Stable error/warning codes for UI messaging & test assertions |

### Legacy Label Normalization Bridge (for M1 Backward Compatibility)
To ensure zero regressions in `App`, `WindowPreview3dComponent`, URL/query params, or existing specs that pass `'Golden Oak'` or `'Double Glazing'`, M1 introduces a pure lookup helper (`resolveFrameFinishId(idOrLabel)` / `resolveGlassTypeId(idOrLabel)`):
- Exact ID match (`'finish.golden-oak'`) -> returns `'finish.golden-oak'`.
- Known legacy label match (`'Golden Oak'`) -> maps to `'finish.golden-oak'`.
- Unknown value (`'Unknown Frame'`) -> returns family default (`'finish.anthracite'`), preserving exact P1 fallback semantics verified in `window-preview-3d.component.spec.ts#L1289-L1308`.

---

## 4. Proposed TypeScript Domain Models & Discriminated Unions

All domain types live in pure TypeScript with **zero** `@angular/*` or `three` runtime imports.

### 4.1 Core Identifiers, Dimensions & Material Specs

```ts
export type ProductFamilyId =
  | 'sliding-window'
  | 'casement-window'
  | 'fixed-window'
  | 'sliding-door'
  | 'hinged-door'
  | 'multi-panel-system';

export type ProductId = `prod.${string}`;
export type FrameFinishId = `finish.${string}`;
export type GlassTypeId = `glass.${string}`;
export type HardwareOptionId = `hw.${string}`;
export type AccessoryId = `acc.${string}`;
export type ConstraintCode = `rule.${string}`;

export interface DimensionsMm {
  readonly widthMm: number;
  readonly heightMm: number;
}

export interface DimensionAxisBoundsMm {
  readonly minMm: number;
  readonly maxMm: number;
  readonly defaultMm: number;
  readonly stepMm: number;
}

export interface DimensionBoundsMm {
  readonly width: DimensionAxisBoundsMm;
  readonly height: DimensionAxisBoundsMm;
}

export interface FrameFinishPbrSpec {
  readonly colorHex: number;
  readonly mullionColorHex: number;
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

export interface FrameFinishSpec {
  readonly id: FrameFinishId;
  readonly legacyLabel: string; // e.g. 'Anthracite' for P1/CSS bridge
  readonly label: string;
  readonly swatchCssHex: string;
  readonly edgeCssRgba: string;
  readonly pbr: FrameFinishPbrSpec;
}

export interface GlassOpticalPbrSpec {
  readonly colorHex: number;
  readonly opacity: number;
  readonly roughness: number;
  readonly clearcoat: number;
  readonly clearcoatRoughness: number;
  readonly reflectivity: number;
  readonly envMapIntensity: number;
}

export interface GlassTypeSpec {
  readonly id: GlassTypeId;
  readonly legacyLabel: string; // e.g. 'Double Glazing'
  readonly label: string;
  readonly thicknessMm: number;
  readonly swatchCssGradient: string;
  readonly pbr: GlassOpticalPbrSpec;
}
```

### 4.2 Sash Configurations (Discriminated Union)

```ts
export type OpeningDirection = 'left' | 'right' | 'inward-left' | 'inward-right' | 'top-hung';
export type TrackAxis = 'horizontal' | 'vertical';

export interface SlidingSashState {
  readonly id: string; // e.g. 'front' | 'back' | 'panel-1'
  readonly trackIndex: number; // 0 = rear, 1 = front, ...
  readonly openFraction: number; // [0, 1]
  readonly slideDirection: 'left' | 'right';
}

export type SashConfiguration =
  | {
      readonly kind: 'sliding-dual';
      readonly frontOpenFraction: number; // [0, 1]
      readonly backOpenFraction: number;  // [0, 1], front + back <= 1
    }
  | {
      readonly kind: 'fixed';
      readonly mullionCount: number;
    }
  | {
      readonly kind: 'casement';
      readonly panels: ReadonlyArray<{
        readonly id: string;
        readonly handing: 'left' | 'right' | 'tilt-turn' | 'fixed';
        readonly openAngleDeg: number; // [0, 90]
      }>;
    }
  | {
      readonly kind: 'sliding-door';
      readonly panels: ReadonlyArray<SlidingSashState>;
      readonly lowThreshold: boolean;
    }
  | {
      readonly kind: 'hinged-door';
      readonly leafCount: 1 | 2;
      readonly primaryHanding: 'inward-left' | 'inward-right' | 'outward-left' | 'outward-right';
      readonly openAngleDeg: number;
      readonly thresholdType: 'standard' | 'flush-accessible';
    }
  | {
      readonly kind: 'multi-panel';
      readonly trackCount: 2 | 3 | 4;
      readonly panelCount: number;
      readonly panels: ReadonlyArray<SlidingSashState>;
    };
```

### 4.3 Hardware, Accessories & Product Configuration Union

```ts
export type HardwareSlot = 'handle' | 'lock' | 'hinge' | 'threshold';

export interface HardwareOptionSpec {
  readonly id: HardwareOptionId;
  readonly slot: HardwareSlot;
  readonly label: string;
  readonly supportedFamilies: readonly ProductFamilyId[];
  readonly finishHex: number;
}

export interface HardwareSelection {
  readonly handleId: HardwareOptionId;
  readonly lockId: HardwareOptionId | null;
  readonly hingeId?: HardwareOptionId | null;
  readonly thresholdId?: HardwareOptionId | null;
}

export interface AccessoryOptionSpec {
  readonly id: AccessoryId;
  readonly label: string;
  readonly supportedFamilies: readonly ProductFamilyId[];
  readonly minWidthMm?: number;
  readonly maxWidthMm?: number;
}

export interface SelectedAccessory {
  readonly id: AccessoryId;
  readonly quantity: number;
}

export interface BaseProductConfiguration {
  readonly productId: ProductId;
  readonly dimensions: DimensionsMm;
  readonly frameFinishId: FrameFinishId;
  readonly glassTypeId: GlassTypeId;
  readonly hardware: HardwareSelection;
  readonly accessories: readonly SelectedAccessory[];
}

export type ProductConfiguration =
  | (BaseProductConfiguration & {
      readonly familyId: 'sliding-window';
      readonly sashConfig: Extract<SashConfiguration, { kind: 'sliding-dual' }>;
    })
  | (BaseProductConfiguration & {
      readonly familyId: 'fixed-window';
      readonly sashConfig: Extract<SashConfiguration, { kind: 'fixed' }>;
    })
  | (BaseProductConfiguration & {
      readonly familyId: 'casement-window';
      readonly sashConfig: Extract<SashConfiguration, { kind: 'casement' }>;
    })
  | (BaseProductConfiguration & {
      readonly familyId: 'sliding-door';
      readonly sashConfig: Extract<SashConfiguration, { kind: 'sliding-door' }>;
    })
  | (BaseProductConfiguration & {
      readonly familyId: 'hinged-door';
      readonly sashConfig: Extract<SashConfiguration, { kind: 'hinged-door' }>;
    })
  | (BaseProductConfiguration & {
      readonly familyId: 'multi-panel-system';
      readonly sashConfig: Extract<SashConfiguration, { kind: 'multi-panel' }>;
    });
```

### 4.4 Declarative Configuration Constraints & Validation Result

```ts
export type ConfigurationConstraint =
  | {
      readonly code: ConstraintCode;
      readonly kind: 'dimension-bounds';
      readonly bounds: DimensionBoundsMm;
    }
  | {
      readonly code: ConstraintCode;
      readonly kind: 'aspect-ratio';
      readonly minRatio: number;
      readonly maxRatio: number;
    }
  | {
      readonly code: ConstraintCode;
      readonly kind: 'coupled-travel-sum';
      readonly maxCombinedFraction: number; // 1.0 for P1.7 two-panel slider
    }
  | {
      readonly code: ConstraintCode;
      readonly kind: 'panel-width-bounds';
      readonly minPanelWidthMm: number;
      readonly maxPanelWidthMm: number;
    }
  | {
      readonly code: ConstraintCode;
      readonly kind: 'finish-compatibility' | 'glass-compatibility' | 'accessory-compatibility';
      readonly allowedIds: readonly string[];
    };

export type ValidationSeverity = 'error' | 'warning' | 'clamped';

export interface ValidationIssue {
  readonly code: ConstraintCode;
  readonly field: 'widthMm' | 'heightMm' | 'frameFinishId' | 'glassTypeId' | 'sashConfig' | 'hardware' | 'accessories';
  readonly severity: ValidationSeverity;
  readonly message: string;
}

export interface ValidationResult<TConfig extends ProductConfiguration = ProductConfiguration> {
  readonly valid: boolean;
  readonly normalized: TConfig; // Clamped/sanitized state ready for pricing & 3D
  readonly issues: readonly ValidationIssue[];
}
```

---

## 5. Declarative Product Catalogue Structure

### 5.1 Catalogue Schema & Pricing Model

```ts
export type PricingModelSpec =
  | {
      readonly kind: 'area-rate';
      readonly ratePerSqMm: number; // 0.015 for P1 sliding-window-2p (preserving exact W*H*0.015)
    }
  | {
      readonly kind: 'matrix-plus-modifiers';
      readonly baseRatePerSqM: number;
      readonly minimumCharge: number;
      readonly finishMultipliers: Readonly<Record<FrameFinishId, number>>;
      readonly glassRatePerSqM: Readonly<Record<GlassTypeId, number>>;
      readonly hardwareAddons: Readonly<Record<HardwareOptionId, number>>;
      readonly accessoryAddons: Readonly<Record<AccessoryId, number>>;
    };

export interface ProductCatalogueEntry {
  readonly productId: ProductId;
  readonly familyId: ProductFamilyId;
  readonly label: string;
  readonly description: string;
  readonly dimensionBounds: DimensionBoundsMm;
  readonly allowedFrameFinishes: readonly FrameFinishId[];
  readonly allowedGlassTypes: readonly GlassTypeId[];
  readonly allowedHardware: readonly HardwareOptionId[];
  readonly allowedAccessories: readonly AccessoryId[];
  readonly constraints: readonly ConfigurationConstraint[];
  readonly pricing: PricingModelSpec;
  readonly defaultConfiguration: ProductConfiguration;
}

export interface ProductCatalogue {
  readonly version: 1;
  readonly frameFinishes: ReadonlyMap<FrameFinishId, FrameFinishSpec>;
  readonly glassTypes: ReadonlyMap<GlassTypeId, GlassTypeSpec>;
  readonly hardwareOptions: ReadonlyMap<HardwareOptionId, HardwareOptionSpec>;
  readonly accessories: ReadonlyMap<AccessoryId, AccessoryOptionSpec>;
  readonly products: ReadonlyMap<ProductId, ProductCatalogueEntry>;
}
```

### 5.2 Catalogue Examples: Existing Product vs. Proposed Future Products

#### Existing Product Entry (Exact Parity with `475951b`)

```ts
export const SLIDING_WINDOW_2P_ENTRY: ProductCatalogueEntry = {
  productId: 'prod.sliding-window-2p',
  familyId: 'sliding-window',
  label: 'Two-Panel Sliding Window',
  description: 'Made-to-measure dual-track sliding window with overlapping sashes.',
  dimensionBounds: {
    width: { minMm: 300, maxMm: 4000, defaultMm: 1200, stepMm: 10 },
    height: { minMm: 300, maxMm: 3000, defaultMm: 1000, stepMm: 10 },
  },
  allowedFrameFinishes: [
    'finish.anthracite',
    'finish.white',
    'finish.jet-black',
    'finish.aluminium-grey',
    'finish.golden-oak',
  ],
  allowedGlassTypes: [
    'glass.double-glazing',
    'glass.triple-glazing',
    'glass.laminated-safety',
    'glass.tinted-solar',
  ],
  allowedHardware: ['hw.pull-handle-architectural', 'hw.cam-lock-central'],
  allowedAccessories: [],
  constraints: [
    {
      code: 'rule.dim.width-range',
      kind: 'dimension-bounds',
      bounds: {
        width: { minMm: 300, maxMm: 4000, defaultMm: 1200, stepMm: 10 },
        height: { minMm: 300, maxMm: 3000, defaultMm: 1000, stepMm: 10 },
      },
    },
    {
      code: 'rule.sash.coupled-track-sum',
      kind: 'coupled-travel-sum',
      maxCombinedFraction: 1,
    },
  ],
  pricing: {
    kind: 'area-rate',
    ratePerSqMm: 0.015, // Preserves exact P1 estimate = widthMm * heightMm * 0.015
  },
  defaultConfiguration: {
    productId: 'prod.sliding-window-2p',
    familyId: 'sliding-window',
    dimensions: { widthMm: 1200, heightMm: 1000 },
    frameFinishId: 'finish.anthracite',
    glassTypeId: 'glass.double-glazing',
    sashConfig: {
      kind: 'sliding-dual',
      frontOpenFraction: 0,
      backOpenFraction: 0,
    },
    hardware: {
      handleId: 'hw.pull-handle-architectural',
      lockId: 'hw.cam-lock-central',
    },
    accessories: [],
  },
};
```

#### Proposed Future Catalogue Entries (Illustrative M2+ Extensions — Not Implemented in M1)

| Product ID | Family | Bounds (`W × H` mm) | `sashConfig.kind` | Key Constraints / Hardware |
|---|---|---|---|---|
| `prod.fixed-picture` | `fixed-window` | `300..3500 × 300..3000` | `'fixed'` (`mullionCount: 0..3`) | No sash handles/locks; optional external cill |
| `prod.casement-1s` | `casement-window` | `400..1200 × 450..1800` | `'casement'` (`handing`, `openAngleDeg`) | `maxPanelWidthMm: 1000`, espagnolette handle + friction stay hinges + child restrictor |
| `prod.sliding-door-2p` | `sliding-door` | `1500..5000 × 1900..2800` | `'sliding-door'` (`lowThreshold`) | Coupled track travel, heavy flush pull + multipoint hook lock, laminated/toughened glass compatibility |
| `prod.hinged-door-1l` | `hinged-door` | `750..1200 × 1950..2400` | `'hinged-door'` (`leafCount: 1`) | Inward/outward swing, threshold type (`standard` / `flush-accessible`), 3-hinge + multipoint lever |
| `prod.multi-slide-4p` | `multi-panel-system` | `2400..8000 × 1800..3000` | `'multi-panel'` (`trackCount: 2..4`, `panelCount: 3..6`) | `panel-width-bounds` (`650..1800` mm/panel), inter-panel track collision rules |

---

## 6. Separation of Concerns: Configuration, Validation, Pricing & Three.js Rendering

### 6.1 Layered Architecture Diagram

```mermaid
flowchart TD
    UI["Angular UI Components (App, Future Panels)"] --> Store["ConfiguratorStore (Angular Signals State Facade)"]
    Store --> Catalogue["ProductCatalogue Registry (Pure TS)"]
    Store --> Validator["Validation & Constraint Engine (Pure TS)"]
    Store --> Pricer["Pricing Engine (Pure TS)"]
    Validator --> Catalogue
    Pricer --> Catalogue
    Store --> View3D["WindowPreview3dComponent (Angular Shell)"]
    View3D --> Lifecycle["ThreeLifecycleController (Renderer, Env, RAF, Observers, Context)"]
    View3D --> DragCtrl["SashDragController (Raycaster, Plane/Screen Drag)"]
    View3D --> BuilderRegistry["AssemblyBuilderRegistry (Keyed by ProductFamilyId)"]
    BuilderRegistry --> SlidingBuilder["SlidingWindowAssemblyBuilder"]
    BuilderRegistry -. "Future M2+" .-> CasementBuilder["Casement / Fixed / Door Builders"]
    SlidingBuilder --> GeoCache["BoundedGeometryCache (32 BufferGeometries, 6 Slots)"]
    SlidingBuilder --> MatRegistry["PersistentMaterialRegistry (6 Materials)"]
```

### 6.2 Boundary Contracts Between Layers

1. **Domain Layer (`src/app/domain/`, `src/app/catalogue/` — Pure TS, zero Angular/Three.js):**
   - `validateConfiguration(config, catalogue) -> ValidationResult`: normalizes dimensions, resolves legacy labels/fallbacks, enforces family-specific `ConfigurationConstraint`s (e.g., `coupled-travel-sum` for `sliding-dual`), and emits structured `ValidationIssue[]`.
   - `calculatePrice(validatedConfig, catalogue) -> PriceBreakdown`: returns `{ total, currency, lineItems, formulaNote }`. For `prod.sliding-window-2p`, `total === widthMm * heightMm * 0.015` exactly.
   - `computeSlidingKinematics(widthMm, heightMm, sashConfig) -> SlidingKinematics`: pure geometry math (`trackSpan`, `sashWidth`, `sashHeight`, `closedSashOffsetX`, `maxSashTravelM`) moved out of `WindowPreview3dComponent` so kinematics are unit-testable without Three.js or `jsdom`.

2. **Application State Facade (`src/app/state/configurator.store.ts` — Angular `@Injectable` / Signals):**
   - Holds active `ProductConfiguration` signal + raw input draft strings (`widthInput`, `heightInput`).
   - Exposes `computed()` signals for `validationResult`, `normalizedConfig`, `priceBreakdown`, `resolvedFrameFinish`, `resolvedGlassType`, and `previewModel` (the render-ready descriptor passed to 3D and 2D).
   - `App` delegates to `ConfiguratorStore` (or wraps it behind the existing `App` getters/setters during M1 so `new App()` and M0 tests stay green).

3. **3D Rendering Layer (`src/app/preview-3d/` — Angular + Three.js):**
   - **Receives pure render data, never performs business pricing or product-catalogue validation:** `WindowPreview3dComponent` maps incoming inputs -> `ResolvedPreviewSpec` via domain helpers, updates `PersistentMaterialRegistry` in place on finish/glass change, invokes the family-specific `AssemblyBuilder` when structural dimensions change, and applies transform-only `position.x` updates when `sashConfig` changes.
   - **Preserves P1.6/P1.7 invariants:**
     - `WEBGL_RENDERER_FACTORY` and `SCENE_ENVIRONMENT_FACTORY` remain the DI seams.
     - `BoundedGeometryCache` preserves the exact 6-slot / 32-`BufferGeometry` bounded ownership and `InstancedMesh` tracking for `sliding-window-2p`.
     - `ThreeLifecycleController` preserves coalesced `requestAnimationFrame`, `IntersectionObserver` + `visibilitychange` deferral, custom camera zoom tracking, and full `dispose()` cleanup.

### 6.3 Data-Flow Sequence (User Edit vs. 3D Sash Drag)

```mermaid
sequenceDiagram
    participant User
    participant UI as "App / Controls"
    participant Store as "ConfiguratorStore"
    participant Domain as "Validator & Pricer (Pure TS)"
    participant Preview3D as "WindowPreview3dComponent"

    User->>UI: "Change width or finish"
    UI->>Store: "updateDimensions / selectFinish"
    Store->>Domain: "validateConfiguration + calculatePrice"
    Domain-->>Store: "normalizedConfig + PriceBreakdown"
    Store-->>UI: "Update quote & ARIA bounds"
    Store-->>Preview3D: "Update inputs (widthMm, finishPbr, ...)"
    Preview3D->>Preview3D: "Update cache/materials + requestRender()"

    User->>Preview3D: "Drag sash in 3D canvas"
    Preview3D->>Preview3D: "Clamp delta via domain kinematics"
    Preview3D-->>Store: "Emit updated sash fraction"
    Store->>Domain: "Re-validate coupled constraint"
    Domain-->>Store: "normalizedConfig (price invariant)"
    Store-->>UI: "Sync slider value & aria-valuemax"
```

---

## 7. Proposed Future Directory Structure

Aligned with the M0 finding in [p2-m0-technical-readiness.md](file:///C:/Users/sovan/Downloads/Code/windowcraft-ai1/docs/p2-m0-technical-readiness.md) that `tsconfig.app.json` compiles `src/**/*.ts` (excluding only `src/**/*.spec.ts`), shared test helpers belong outside `src/` under `testing/`.

```text
windowcraft-ai1/
├── docs/
│   ├── p17-independent-code-review.md
│   ├── p2-m0-technical-readiness.md
│   └── p2-m1-technical-design-proposal.md
├── testing/                                      # Zero-config shared test helpers (excluded from tsconfig.app.json)
│   ├── browser-mocks.helper.ts                   # MockResizeObserver, MockIntersectionObserver, mockAnimationFrames
│   └── three-preview.helper.ts                   # createFakeRenderer, createFakeEnvironment, scene/Box3 assertions
└── src/
    ├── main.ts
    ├── styles.css
    └── app/
        ├── app.ts / app.html / app.css / app.spec.ts
        ├── app.config.ts / app.routes.ts
        ├── domain/                               # Pure TypeScript — ZERO Angular or Three.js imports
        │   ├── models/
        │   │   ├── ids.ts
        │   │   ├── dimensions.ts
        │   │   ├── materials.ts
        │   │   ├── sash-configuration.ts
        │   │   ├── hardware.ts
        │   │   ├── constraints.ts
        │   │   └── product-configuration.ts
        │   ├── validation/
        │   │   ├── validate-configuration.ts
        │   │   └── validate-configuration.spec.ts
        │   ├── pricing/
        │   │   ├── calculate-price.ts
        │   │   └── calculate-price.spec.ts
        │   └── kinematics/
        │       ├── sliding-kinematics.ts
        │       └── sliding-kinematics.spec.ts
        ├── catalogue/                            # Declarative product & material definitions (Pure TS)
        │   ├── frame-finishes.catalogue.ts
        │   ├── glass-types.catalogue.ts
        │   ├── hardware.catalogue.ts
        │   ├── products.catalogue.ts
        │   └── legacy-label-bridge.ts
        ├── state/                                # Angular signal store / facade
        │   ├── configurator.store.ts
        │   └── configurator.store.spec.ts
        └── window-preview-3d/                    # 3D rendering module (initially kept at existing path)
            ├── window-preview-3d.component.ts / .html / .css / .spec.ts
            ├── three/
            │   ├── bounded-geometry-cache.ts
            │   ├── material-registry.ts
            │   ├── sash-drag-controller.ts
            │   └── builders/
            │       ├── assembly-builder.ts       # Strategy interface keyed by ProductFamilyId
            │       └── sliding-window-builder.ts # Extracted P1.7 two-panel builder
            └── lifecycle/
                └── three-lifecycle-controller.ts
```

> **Path Note:** Keeping `src/app/window-preview-3d/` in place during M1 avoids breaking imports or path expectations in existing tests and docs; moving it under `src/app/features/` can wait for M2 if desired.

---

## 8. Backward Compatibility, Risks & Architectural Alternatives

### 8.1 Backward Compatibility Requirements
1. **`App` Public API & `new App()` Tests:** Preserve all public getters/setters (`width`, `height`, `widthInput`, `heightInput`, `frameColor`, `glassType`, `frontSashOpen`, `backSashOpen`, `frontSashPercent`, `backSashPercent`, `maxFrontSashPercent`, `maxBackSashPercent`, `estimatedPrice`) and methods (`onWidthInput`, `commitWidthInput`, `onHeightInput`, `commitHeightInput`, `onFrontSashInput`, `onBackSashInput`, `resetSashes`). If `App` delegates to `ConfiguratorStore`, `new App()` must remain constructible without `TestBed` (e.g., default-instantiating `ConfiguratorStore` or fallback service when outside an injection context, or keeping `ConfiguratorStore` free of `inject()`).
2. **`WindowPreview3dComponent` Public API & Alias:** Preserve existing signal `input()`s (`width`, `height`, `frameColor`, `glassType`), `model()`s (`frontSashOpen`, `backSashOpen`), DI tokens (`WEBGL_RENDERER_FACTORY`, `SCENE_ENVIRONMENT_FACTORY`), and `export { WindowPreview3dComponent as WindowPreview3d }` until M1 cleanup explicitly retires the alias.
3. **Existing Spec Private-State Casts (`PreviewInternalState`):** `app.spec.ts` and `window-preview-3d.component.spec.ts` access private fields (`windowGroup`, `geometryDisposables`, `widthGeometryCache`, `sashFrontGroup`, `sashBackGroup`, `controls`, `raycaster`, `handleAnimationFrame`, etc.). Extracting collaborators in M1 must either keep façade references on `WindowPreview3dComponent` or update spec adapters cleanly without weakening any P1.6/P1.7 invariant assertions.
4. **2D CSS Attribute Selectors (`app.css` & `app.spec.ts`):** `app.css#L362-L402` and `app.spec.ts#L147-L148` depend on `data-frame="Golden Oak"` and `data-glass="Tinted Solar Glass"`. Keep `legacyLabel` driving `data-frame`/`data-glass` in M1 until CSS switches to CSS custom properties driven directly by `FrameFinishSpec` / `GlassTypeSpec`.
5. **Production Style Budget (`angular.json`):** `src/app/app.css` is already `7.05 kB` compiled (`0.95 kB` below the `8 kB` error limit). Any new M1/M2 UI controls must not grow `app.css`; extract sub-panel components or move shared styles to `src/styles.css`.

### 8.2 Key Migration Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| **Breaking M0 characterization tests during M1 extraction** | High | Gate every M1 increment on green M0 characterization suite; keep `App` and `WindowPreview3dComponent` public contracts stable via facade/bridge adapters |
| **`new App()` failing if `App` adopts constructor `inject(ConfiguratorStore)`** | High | Keep `ConfiguratorStore` pure/inject-free so `App` can default `private readonly store = inject(ConfiguratorStore, { optional: true }) ?? new ConfiguratorStore()` (or instantiate directly) |
| **Geometry cache / disposal regression when splitting `WindowPreview3dComponent`** | High | Extract `BoundedGeometryCache` and `SlidingWindowAssemblyBuilder` behind the existing 32-geometry, 34-instanced-mesh, 6,424-triangle invariant tests |
| **Exceeding `8 kB` `anyComponentStyle` budget on `app.css`** | Medium | Keep `app.css` untouched or shrink it by moving `[data-frame]`/`[data-glass]` CSS overrides to bound CSS custom properties (`--frame`, `--glass`) |
| **Silent divergence between legacy label strings and stable IDs** | Medium | Centralize `LEGACY_LABEL_BRIDGE` in `src/app/catalogue/` and test round-trip resolution for all 5 finishes and 4 glass types |

### 8.3 Alternatives Considered

| Decision | Chosen Option | Alternative Rejected | Rationale |
|---|---|---|---|
| **Catalogue Format** | Typed TypeScript modules (`as const` / `satisfies`) | Runtime JSON files loaded via `HttpClient` | Compile-time exhaustiveness across `ProductFamilyId` unions, zero async loading flicker at bootstrap, no extra bundle/network state |
| **Domain Coupling** | Pure TS `domain/` + `catalogue/` (no Angular/Three.js) | Angular `@Injectable` services with Three.js types inside `domain/` | Enables millisecond Vitest execution without `TestBed`, guarantees business logic stays portable and independent of WebGL |
| **3D Extensibility** | Strategy interface `WindowAssemblyBuilder` keyed by `ProductFamilyId` | Large `switch` inside `WindowPreview3dComponent` | Keeps Three.js lifecycle/caching/raycasting shared while isolating product-specific geometry math per family |
| **Component Migration** | Facade bridge preserving `App` & `WindowPreview3dComponent` APIs | Immediate breaking rewrite to `[config]="..."` single input | Protects P1 tests and M0 characterization suite; allows incremental M1 steps |

---

## 9. Incremental M1 Implementation Sequence (Provisional)

Every phase below is designed to leave all existing P1 tests (`75/75`), upcoming M0 characterization tests, and `npm run build` green:

1. **M1.0 — Shared Test Helper Consolidation (`testing/*.helper.ts`):**
   - Extract `MockResizeObserver`, `MockIntersectionObserver`, `mockAnimationFrames`, `createFakeRenderer`, `createFakeEnvironment`, and geometry inspection helpers into `testing/` without altering test assertions or `tsconfig*.json`.
2. **M1.1 — Pure Domain Models & Declarative Catalogue (`src/app/domain/models/`, `src/app/catalogue/`):**
   - Introduce typed IDs, discriminated unions, `FrameFinishSpec`, `GlassTypeSpec`, `SLIDING_WINDOW_2P_ENTRY`, and `legacy-label-bridge.ts`.
   - Zero changes to `App` or `WindowPreview3dComponent` yet; verify with new pure domain unit tests.
3. **M1.2 — Pure Validation, Pricing & Sliding Kinematics (`src/app/domain/validation/`, `pricing/`, `kinematics/`):**
   - Implement `validateConfiguration`, `calculatePrice`, and `computeSlidingKinematics` matching exact `475951b` behavior.
   - Verify parity against M0 characterization expectations in pure Vitest.
4. **M1.3 — `ConfiguratorStore` & `App` Delegation:**
   - Introduce `ConfiguratorStore` backed by the pure domain functions and delegate `App` getters/setters/methods to it while preserving `new App()` constructibility and existing `App` public API + template bindings.
5. **M1.4 — 3D Material, Geometry Cache & `SlidingWindowAssemblyBuilder` Extraction:**
   - Extract `BoundedGeometryCache`, `PersistentMaterialRegistry`, `SlidingWindowAssemblyBuilder`, `SashDragController`, and `ThreeLifecycleController` from `WindowPreview3dComponent`, keeping `WindowPreview3dComponent` as the thin Angular host shell with intact `WEBGL_RENDERER_FACTORY`, `SCENE_ENVIRONMENT_FACTORY`, `input()`/`model()` API, and disposal guarantees.
6. **M1.5 — Catalogue-Driven UI Options & Legacy Cleanup Evaluation:**
   - Drive `#frameColor` and `#glassType` `<select>` options (and CSS `--frame` / `--glass` variables if safe under `app.css` budget) from `ProductCatalogueEntry`, while keeping legacy label compatibility in `WindowPreview3dComponent` until explicitly retired.

---

## 10. M1 Acceptance Criteria (Provisional)

M1 is complete only when **all** of the following hold:
- [ ] **Zero Behavioural Regressions:** All `75` P1 tests and the full M0 characterization suite pass via `npm test -- --watch=false` without relaxing assertions.
- [ ] **Pure Domain Isolation:** `src/app/domain/**` and `src/app/catalogue/**` contain zero imports from `@angular/*` or `three` (verifiable via static import check / `tsconfig`).
- [ ] **Single Source of Truth:** Dimension bounds, finish presets, glass presets, pricing (`width * height * 0.015` for `prod.sliding-window-2p`), and coupled sash clamping exist in one canonical domain/catalogue location rather than duplicated across `app.ts`, `app.css`, and `window-preview-3d.component.ts`.
- [ ] **Stable IDs + Legacy Bridge:** Catalogue entries, finishes, glass types, hardware, and accessories use stable IDs independent of display labels, while legacy label inputs still resolve identically for backward compatibility.
- [ ] **Extensible Family Strategy:** `WindowPreview3dComponent` delegates geometry construction to `AssemblyBuilderRegistry` keyed by `ProductFamilyId`, ready for M2+ product families without modifying core lifecycle/RAF/disposal logic.
- [ ] **3D Performance & Disposal Invariants Intact:** `prod.sliding-window-2p` preserves `32` cached `BufferGeometry` objects across 6 bounded slots, `34` `InstancedMesh` objects, `49` renderable meshes, `6,424` triangles, `6` persistent materials, transform-only sash movement, and zero resource leaks on `destroy()`.
- [ ] **Production Build Clean:** `npm run build` exits with code `0` and no budget errors (`anyComponentStyle` on `app.css` remains under `8 kB`).
