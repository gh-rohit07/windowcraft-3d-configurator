# WindowCraft 3D Configurator — P2 M0 Technical Readiness Audit

- **Audit Date:** 2026-12-06
- **Working Directory:** `C:\Users\sovan\Downloads\Code\windowcraft-ai1`
- **Branch:** `feature/p17-code-review`
- **Baseline Commit (`HEAD`):** `475951beb55ea1842b17a15744cc69577d7bbc7d` (`Complete P1.7.1 sash interaction and accessibility fixes`)
- **Audit Scope:** Read-only technical readiness assessment for P2 M0 (characterization test baseline and architectural preparation; zero edits to production code, tests, dependencies, or configuration).
- **Environment Verification Update:** See [Section 10](#10-environment-readiness-verification-update) — `npm ci`, `npm test -- --watch=false` (`75/75` passed), and `npm run build` (`0` errors, `2` expected budget warnings) subsequently verified; verdict **READY FOR P2 M0**.

---

## 1. Executive Summary

The codebase at commit `475951b` matches the expected baseline and is well-structured for introducing P2 M0 characterization tests without modifying production code, **with one immediate environment blocker**: `node_modules` is not installed in `C:\Users\sovan\Downloads\Code\windowcraft-ai1`, so neither `npm test -- --watch=false` nor `npm run build` can execute until dependencies are installed.

From an engineering and testability perspective:
- **Domain & Configuration State (`App`):** `App` (`src/app/app.ts`) uses Angular `signal()` fields with **zero `inject()` dependencies**, meaning pricing, dimension validation, configuration setters/getters, and sash constraint math can be characterized directly via `new App()` in pure Vitest—or through DOM + `TestBed` for template and two-way `[(frontSashOpen)]` / `[(backSashOpen)]` integration.
- **3D Scene & Lifecycle (`WindowPreview3dComponent`):** `src/app/window-preview-3d/window-preview-3d.component.ts` cleanly exposes `WEBGL_RENDERER_FACTORY` and `SCENE_ENVIRONMENT_FACTORY` `InjectionToken`s, enabling deterministic `jsdom` testing of initialization, WebGL fallback, context loss/restoration, `requestAnimationFrame` coalescing, visibility/viewport deferral, bounded 32-geometry caching, and disposal.
- **Primary Friction for M0:** Deep inspection of Three.js internals (cache buckets, `geometryDisposables`, `controls`, `raycaster`) currently relies on `as unknown as PreviewInternalState` type assertions against `private` component fields, and reusable test fakes/mocks are duplicated inline across `src/app/app.spec.ts` and `src/app/window-preview-3d/window-preview-3d.component.spec.ts`.

---

## 2. Git & Environment Verification

| Check | Command | Result |
|---|---|---|
| Branch | `git -C C:\Users\sovan\Downloads\Code\windowcraft-ai1 branch --show-current` | `feature/p17-code-review` |
| Commit (`HEAD`) | `git -C C:\Users\sovan\Downloads\Code\windowcraft-ai1 rev-parse --short HEAD` | `475951b` (matches expected `475951b`) |
| Git Status | `git -C C:\Users\sovan\Downloads\Code\windowcraft-ai1 status --short` | `?? docs/` (clean tracked working tree; existing `docs/p17-independent-code-review.md` preserved) |
| Dependencies (`node_modules`) | `Test-Path C:\Users\sovan\Downloads\Code\windowcraft-ai1\node_modules` | `False` |

Recent commit history verified:
- `475951b` — `Complete P1.7.1 sash interaction and accessibility fixes` (modified `app.html`, `app.spec.ts`, `app.ts`, `window-preview-3d.component.spec.ts`, `window-preview-3d.component.ts`)
- `933ea26` — `Complete P1.7 interactive sliding sash functionality`
- `d207d00` — `Optimize 3D rendering and camera behavior`
- `d92ac0b` — `Optimize 3D geometry caching and rebuilding`
- `4d059a9` — `Optimize 3D rendering and fix frame geometry`

---

## 3. Angular Application & Three.js Architecture

### 3.1 Toolchain & Project Configuration
- **Framework & Build (`package.json`, `angular.json`):** Angular `^22.3.0` (`@angular/build:application` and `@angular/build:unit-test`), TypeScript `~6.0.2`, RxJS `~7.8.0`, Three.js `^0.187.0` (`@types/three` `^0.187.0`), Vitest `^5.0.0`, `jsdom` `^31.0.0`.
- **TypeScript Strictness (`tsconfig.json`, `tsconfig.spec.json`):** `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `isolatedModules`, `strictInjectionParameters`, `strictInputAccessModifiers`. `tsconfig.spec.json` includes `vitest/globals`.
- **Bundle Budgets (`angular.json`):** Production configuration enforces `initial` (`500kB` warning / `1MB` error) and `anyComponentStyle` (`4kB` warning / `8kB` error).
- **Bootstrap (`src/main.ts`, `src/app/app.config.ts`, `src/app/app.routes.ts`):** Standalone bootstrap of `App` with `provideBrowserGlobalErrorListeners()` and `provideRouter([])`.

### 3.2 Root Configurator Component (`App`)
- **Files:** `src/app/app.ts` (189 lines), `src/app/app.html` (234 lines), `src/app/app.css` (9,912 bytes on disk).
- **State Model:** Signal-backed private state (`_width`, `_height`, `_widthInput`, `_heightInput`, `_frameColor`, `_glassType`, `_frontSashOpen`, `_backSashOpen`) exposed through public getters/setters and derived getters (`frontSashPercent`, `backSashPercent`, `maxFrontSashPercent`, `maxBackSashPercent`, `estimatedPrice`).
- **Validation & Pricing Logic (currently embedded in `App`):**
  - Bounds: width `300..4000` mm (default `1200`), height `300..3000` mm (default `1000`).
  - `validateDimension(rawValue, min, max, fallback)`: trims string; empty string returns `fallback`, otherwise delegates to `clampFinite(Number(trimmed), min, max, fallback)`.
  - `clampSashOpen(value, otherOpen)`: returns `0` for non-finite inputs, otherwise clamps to `[0, max(0, 1 - otherOpen)]`.
  - `estimatedPrice`: `this._width() * this._height() * 0.015` (depends strictly on validated dimensions; unaffected by frame color, glass type, or sash positions).
- **Template & Sub-views:**
  - Uses native DOM bindings (`[value]`, `(input)`, `(change)`, `(blur)`, `[attr.aria-*]`) with no `FormsModule` or Angular pipes.
  - Renders a 2D CSS preview (`.window` with static `.sash--fixed` and `.sash--sliding`), `<app-window-preview-3d>` with `[width]`, `[height]`, `[frameColor]`, `[glassType]`, `[(frontSashOpen)]`, `[(backSashOpen)]`, and the `<aside class="quote">` summary.

### 3.3 Three.js Component (`WindowPreview3dComponent`)
- **Files:** `src/app/window-preview-3d/window-preview-3d.component.ts` (2,563 lines), `.html` (16 lines), `.css` (36 lines). Also exports alias `WindowPreview3d`.
- **Change Detection & Signals:** `ChangeDetectionStrategy.OnPush`; signal inputs `width`, `height`, `frameColor`, `glassType`; two-way `model<number>(0)` signals `frontSashOpen` and `backSashOpen`; protected `unavailable = signal(false)`.
- **Dependency Injection Seams:**
  - `WEBGL_RENDERER_FACTORY`: `(canvas) => new THREE.WebGLRenderer({ canvas, antialias: true })`
  - `SCENE_ENVIRONMENT_FACTORY`: creates `PMREMGenerator` + `RoomEnvironment`, generates environment texture (`fromScene(..., 0.04)`), and disposes both in `finally`.
- **Reactive Effects & Init:**
  - `constructor()` registers `destroyRef.onDestroy(() => this.dispose())`, `afterNextRender(() => this.initThree())`, and four `effect()` blocks:
    1. `(width, height)` -> `clampMm` -> short-circuit if unchanged -> `rebuildWindowGeometry()`, `updateCameraFraming(false)`, `requestRender()`.
    2. `frameColor` -> `applyFrameColor()` -> `requestRender()` only if preset changed.
    3. `glassType` -> `applyGlassType()` -> `requestRender()` only if preset changed.
    4. `(frontSashOpen, backSashOpen)` -> `syncSashOpenState(rawFront, rawBack, false)` -> `requestRender()` only if applied positions changed.
- **Scene Graph & Hardware Modeling:**
  - `THREE.Scene` (`0xeef1f6`, `environmentIntensity = 0.75`), `PerspectiveCamera` (`fov = 40`, `near = 0.05`, `far = 50`), `OrbitControls` (`enableDamping = true`, `dampingFactor = 0.08`, polar bounds `15°..165°`), 3 lights (`HemisphereLight` + 2 `DirectionalLight`s).
  - 6 persistent materials (`frameMaterial`, `mullionMaterial`, `glassMaterial`, `handleMaterial`, `hardwareAccentMaterial`, `sealMaterial`) mutated in place across color/glass changes.
  - `windowGroup` contains outer frame, top/bottom dual tracks, `sashBackGroup` (with reparented `meeting-stile` and `lock-keeper`), and `sashFrontGroup` (with `sash-lock`).
  - At rest: 49 renderable meshes (34 `InstancedMesh` + 15 single `Mesh` objects), 119 logical instances, 6,424 triangles, 32 shared `BufferGeometry` instances.
- **Sash Kinematics & Pointer Raycasting:**
  - `maxSashTravelM = Math.max(0, trackSpan - sashWidth - SASH_HANDLE_CLEARANCE)` (`SASH_HANDLE_CLEARANCE = 0.021` m).
  - Sash positions update strictly via `Group.position.x` + `windowGroup.updateMatrixWorld(true)` without geometry rebuilds.
  - Canvas capture-phase pointer handlers raycast `[sashFrontGroup, sashBackGroup]`, disable `OrbitControls` during drag, use camera-facing YZ-plane intersection (`planeDot >= 0.25`) with screen-space projection fallback for edge-on angles, isolate secondary pointers, and support `lostpointercapture`.

---

## 4. Existing Test Coverage & Reusable Testing Utilities

### 4.1 Current Test Inventory
1. **`src/app/app.spec.ts` (355 lines — 5 `it` blocks + 1 `it.each` block with 6 cases; 11 test cases total):**
   - App creation, initial title and quote (`18000.00`).
   - Initial input forwarding to `WindowPreview3dComponent`.
   - Full synchronization across 2D CSS preview, 3D geometry/materials, and estimated price for valid inputs (`2400 x 1500`, `Golden Oak`, `Tinted Solar Glass`).
   - Validation edge cases (`''`, `'abc'`/`'NaN'`, `'0'`, negative, below min, above max) + `blur` commit normalization.
   - Sash slider synchronization, coupled remaining-travel clamping (`65%` / `35%`), native `max` + ARIA synchronization, half-percent rounding edge case (`0.505` + `0.495`), price invariance, and `resetSashes()`.

2. **`src/app/window-preview-3d/window-preview-3d.component.spec.ts` (2,563 lines — 29 `it` blocks + 7 `it.each` blocks; 36 test definitions):**
   - WebGL failure fallback and partial initialization cleanup.
   - Tone mapping, `RoomEnvironment` PMREM generation & error cleanup, studio lighting.
   - Assembly mesh/instancing/triangle invariants (`32` geometries, `34` instanced meshes, `49` meshes, `119` logical instances, `6,424` triangles) and positive `BoxGeometry`/bounding-box checks across extreme aspect ratios.
   - Handle/lock proportionality, camera framing, `OrbitControls` damping, resize and custom zoom preservation, zero-sized container deferral.
   - `requestAnimationFrame` coalescing, `document.hidden` + `IntersectionObserver` pause/resume, destroy cancellation.
   - 6-bucket geometry cache population, selective bucket reuse vs disposal across width/height changes, exact hardware clamp boundaries (`343/344`, `345/346`, `491/492`, `623/624` mm), bounded 32-geometry invariant across repeated resizes, dimension sanitization.
   - In-place material updates for all 5 frame presets and 4 glass presets without geometry rebuilds.
   - Independent & coupled sash travel (`300`, `1200`, `4000` mm), `Box3` non-intersection assertions (including `handle-standoff` and `lock-keeper`), normalized opening preservation across width resizes.
   - Mocked and real un-mocked `THREE.Raycaster` dragging, right-click passthrough, multi-pointer isolation, `lostpointercapture`, near edge-on drag (`~88.5°`), `webglcontextlost` / `webglcontextrestored`, and full `destroy()` disposal verification.

### 4.2 Existing Reusable Test Utilities (Currently Inline)
All reusable test helpers currently live inline inside `app.spec.ts` and `window-preview-3d.component.spec.ts` (not yet in a shared `src/testing/` helper):

| Helper / Mock | Location(s) | Purpose |
|---|---|---|
| `createFakeRenderer()` | `app.spec.ts#L12`, `window-preview-3d.component.spec.ts#L70` | Stubs `WebGLRenderer` (`render`, `dispose`, `forceContextLoss`, `setSize`, `setPixelRatio`) with Vitest spies in the 3D spec |
| `createFakeEnvironment()` | `window-preview-3d.component.spec.ts#L90` (inline in `app.spec.ts#L45`) | Provides `THREE.Texture` + `disposeSpy` for `SCENE_ENVIRONMENT_FACTORY` |
| `MockResizeObserver` | `app.spec.ts#L23`, `window-preview-3d.component.spec.ts#L100` | Stubs `ResizeObserver`; 3D spec tracks `.instances` and provides `.trigger()` |
| `MockIntersectionObserver` | `window-preview-3d.component.spec.ts#L115` | Stubs `IntersectionObserver` with `.instances` and `.trigger(isIntersecting)` |
| `mockAnimationFrames()` | `window-preview-3d.component.spec.ts#L228` | Intercepts `requestAnimationFrame` / `cancelAnimationFrame` with `flushNext()`, `flushAll()`, `callsFor()` |
| `setupComponent()` / `createAppFixture()` | `window-preview-3d.component.spec.ts#L172`, `app.spec.ts#L59` | Configures `TestBed`, overrides DI tokens, sets `.preview-container` `clientWidth`/`clientHeight` |
| Scene inspection helpers (`collectMeshes`, `countLogicalInstances`, `countSceneTriangles`, `expandWorldBoxes`, `expectPositiveMeshGeometries`) | `window-preview-3d.component.spec.ts#L266-L331` | Traverses `windowGroup`, expands `InstancedMesh` world boxes, checks mesh/triangle/bound invariants |
| Private-state casts (`get3dInternals`, `getSceneState`) | `app.spec.ts#L72`, `window-preview-3d.component.spec.ts#L224` | Type-casts component instance to inspect private Three.js fields |

---

## 5. Testing Domain Logic Without Modifying Production Code

All four domain areas in `App` and `WindowPreview3dComponent` can be covered by characterization tests today with **zero production changes**:

1. **Production Pricing (`estimatedPrice`):**
   - **Unit (no `TestBed`):** Instantiate `const app = new App()` directly (constructor has no `inject()` calls). Assert `app.estimatedPrice` across default (`1200 * 1000 * 0.015 = 18000`), boundary (`300 x 300`, `4000 x 3000`), decimal inputs (`onWidthInput('1200.5')`), and invariance across `frameColor`, `glassType`, `frontSashOpen`, and `backSashOpen`.
   - **Integration (`TestBed`):** Assert `.quote__number` text formatting (`.toFixed(2)`) and ARIA live region updates.

2. **Dimension Validation (`validateDimension`, `clampFinite`, `clampMm`):**
   - **`App` unit (`new App()`):** Test both entry paths—property setters (`app.width = ...`, `app.height = ...`) and raw text input + blur commit (`app.onWidthInput(raw)` + `app.commitWidthInput()`, `onHeightInput` + `commitHeightInput`).
   - **Important behavioral nuances to characterize explicitly:**
     - `onWidthInput('   ')` -> `validateDimension` returns fallback (`1200`), whereas `app.width = Number('   ')` passes `0` into `clampFinite` and clamps to `300`.
     - `Number('Infinity')` / `Number('-Infinity')` / `Number('NaN')` -> `!Number.isFinite` -> fallback (`1200` / `1000`).
     - Finite decimal values (e.g., `'1200.5'`, `300.25`) are **not** rounded by `App` or `WindowPreview3dComponent` (`<input step="10">` is only a browser step hint).
   - **`WindowPreview3dComponent` independent clamping:** Use `fixture.componentRef.setInput('width', ...)` / `'height'` and assert resulting `windowGroup` mesh dimensions (`frame-horizontal`, `frame-vertical`) and `frame-horizontal.geometry.parameters.width`.

3. **Configuration State (`frameColor`, `glassType`, `widthInput`, `heightInput`):**
   - **Unit (`new App()`):** Assert initial values, setter/getter updates, and divergence between `widthInput` (preserves raw user typing during `onWidthInput`, e.g., `''` or `'150'`) and `width` (immediately sanitized to `1200` or `300`) until `commitWidthInput()` reconciles `widthInput` to `String(validated)`.
   - **Unknown preset behavior:** `App` stores arbitrary `frameColor`/`glassType` strings verbatim (and reflects them in `.window[data-frame]`, `.quote__detail`, etc.), while `WindowPreview3dComponent` falls back to `'Anthracite'` / `'Double Glazing'` presets without mutating its inputs.

4. **Sash Constraints (`clampSashOpen`, `syncSashOpenState`, `frontSashPercent`/`backSashPercent`):**
   - **Unit (`new App()`):** Test `app.frontSashOpen = x` / `app.backSashOpen = y`, `maxFrontSashPercent`, `maxBackSashPercent`, `resetSashes()`, and `onFrontSashInput`/`onBackSashInput` (using `document.createElement('input')` in `jsdom` to verify imperative `target.value` rewrite).
   - **Important edge cases to characterize:**
     - Sequential precedence: setting `frontSashOpen` when `backSashOpen` is already `0.6` clamps `frontSashOpen` to `0.4` without reducing `backSashOpen`.
     - Half-percent rounding asymmetry (`frontSashOpen = 0.505`, `backSashOpen = 0.495`): `frontSashPercent` rounds to `51`, and `backSashPercent` applies `Math.min(100 - frontSashPercent, Math.round(...))` = `49` (`51 + 49 <= 100`) even though `0.495 * 100` rounds to `50`.
     - Direct two-way `model()` sync in `TestBed`: mutating `preview.frontSashOpen.set(...)` propagates back to `App` and updates slider DOM values and `aria-valuemax`.

---

## 6. Challenges When Introducing Characterization Tests

1. **Missing `node_modules` Blocker:** Tests cannot be executed right now without installing npm dependencies.
2. **Private Field Coupling (`PreviewInternalState`):** `WindowPreview3dComponent` encapsulates all Three.js handles, cache records, and tracking sets as `private`. Tests characterizing internal state transitions (e.g., `hasCustomZoom`, `animationFrameId`, `widthGeometryCache`) must cast `componentInstance as unknown as ...`, creating a compile-time/runtime coupling if M0/M1 renames or extracts services.
3. **Duplicated Validation & Clamping Logic Across `App` and `WindowPreview3dComponent`:** Because `WindowPreview3dComponent` re-clamps `width`, `height`, `frontSashOpen`, and `backSashOpen` independently from `App`, characterization suites must cover *both* components separately plus their two-way `model()` binding boundary.
4. **`jsdom` Environment & Async Timing:**
   - `.preview-container` reports `0 x 0` layout dimensions in `jsdom` unless `clientWidth`/`clientHeight` are stubbed before `fixture.detectChanges()`.
   - `ResizeObserver`, `IntersectionObserver`, `canvas.getBoundingClientRect()`, `setPointerCapture`, `releasePointerCapture`, and `hasPointerCapture` require explicit stubs/mocks.
   - `app.spec.ts` currently does **not** mock `window.requestAnimationFrame` or `IntersectionObserver` (unlike `window-preview-3d.component.spec.ts`), meaning RAF callbacks scheduled by `App` integration tests run on real `jsdom` timers unless mocked.
5. **No Real WebGL Context in `jsdom`:** `WEBGL_RENDERER_FACTORY` and `SCENE_ENVIRONMENT_FACTORY` must be overridden in every `TestBed` test that mounts `WindowPreview3dComponent` (or `App`). GPU shader compilation, depth sorting, transparent glass rendering, and WebGL pixel output remain outside `jsdom` unit test reach.
6. **Subtle `1e-6` Epsilon Deadband in `WindowPreview3dComponent`:** `syncSashOpenState` and `setInteractiveSashOpen` ignore deltas `<= 1e-6`, which should be accounted for when testing tiny normalized sash updates.

---

## 7. Rendering Lifecycle, Geometry Caching & Resource Disposal Testability

### 7.1 Rendering Lifecycle
- **Testability: High.** All external browser triggers (`ResizeObserver`, `IntersectionObserver`, `document.visibilitychange`, `requestAnimationFrame`, `cancelAnimationFrame`, `webglcontextlost`, `webglcontextrestored`) are cleanly decoupled from WebGL via DI tokens and standard DOM events.
- **Observability:** Render scheduling and coalescing are externally observable via `fake.renderSpy` and `requestAnimationFrame` spy counts without needing private field access. OrbitControls damping continuation (`controlsDamping`) and `hasCustomZoom` are observable via multi-frame RAF flushes and camera position after resize, though direct state assertions use `PreviewInternalState`.

### 7.2 Geometry Caching
- **Architecture:** Six bounded single-entry cache slots (`staticGeometries` [7], `widthGeometryCache` [9], `heightGeometryCache` [9], `handleGeometryCache` [3], `lockGeometryCache` [3], `paneGeometryCache` [1]) holding 32 total `BufferGeometry` objects tracked in `geometryDisposables`.
- **Cache Keys:** Strict equality (`===`) on `widthM`, `heightM`, `handleHeight`, `lockHeight`, and `(widthM, heightM)`. Hardware caches naturally hit across `height` changes within clamped regimes (`height <= 343` mm for handles; `height <= 345` mm or `>= 492` mm for locks; `height >= 624` mm for handles).
- **Testability: High.** Even *without* private cache field casts, geometry reuse vs replacement can be verified externally by collecting `Mesh.geometry` references from `windowGroup.traverse(...)` and spying on `geometry.dispose()`. Private casts (`geometryDisposables` and the 6 cache fields) are only needed to assert exact internal bucket boundaries and slot cleanup on `destroy()`.

### 7.3 Resource Disposal
- **Testability: High.**
  - `dispose()` tears down RAF (`cancelAnimationFrame`), `visibilitychange`, `IntersectionObserver`, `ResizeObserver`, `OrbitControls` listener + `controls.dispose()`, 7 canvas listeners, `instancedMeshDisposables` (34 `InstancedMesh`es), `geometryDisposables` (32 `BufferGeometry` instances), `scene.clear()`, `environmentHandle.dispose()`, `materialDisposables` (6 `Material`s), `renderer.dispose()`, and `renderer.forceContextLoss()`.
  - Partial initialization failure (`initThree()` catch block) and `webglcontextlost`/`restored` environment regeneration are both deterministically testable via throwing mocks and synthetic events.
- **Verified Lifecycle Detail (from code inspection):** `dispose()` (`window-preview-3d.component.ts#L2476-L2556`) resets `closedSashOffsetX` and `maxSashTravelM` to `0`, but does **not** reset `appliedFrontOpen` or `appliedBackOpen` to `0` (already noted in `docs/p17-independent-code-review.md` L2; harmless on `DestroyRef` destroy, relevant only if re-initialization were ever introduced).

---

## 8. Unit Test & Production Build Execution Results

Both commands were executed directly in `C:\Users\sovan\Downloads\Code\windowcraft-ai1` without modifying dependencies or files:

| Check | Command | Exit Code | Actual Output |
|---|---|---:|---|
| Unit Tests | `npm test -- --watch=false` (`ng test --watch=false`) | `1` | `Node packages may not be installed. Try installing with 'npm install'.` / `Error: Could not find the '@angular/build:unit-test' builder's node package.` |
| Production Build | `npm run build` (`ng build`) | `1` | `Node packages may not be installed. Try installing with 'npm install'.` / `Error: Could not find the '@angular/build:application' builder's node package.` |

> **Verification Status:** Automated test execution and production build verification are **blocked** in this repository checkout solely due to the absence of `node_modules` (`@angular/build` and dependencies not installed). All source, config, math, and test assertions in this report were verified directly by reading the repository files.

---

## 9. Technical Risks, Limitations & Recommendations for M0

### Risks & Limitations
1. **Unverified Runtime Baseline (`node_modules` Missing):** Although existing specs look thorough on inspection, neither the baseline `ng test` pass nor the `ng build` bundle-budget check has been observed executing in `windowcraft-ai1`.
2. **Component Style Budget Pressure (`app.css`):** `src/app/app.css` is `9,912` bytes raw on disk against `angular.json`'s `anyComponentStyle` budget (`4kB` warning / `8kB` error). Even after Angular CSS minification, `app.css` has tight headroom; adding UI styles in `app.css` during later milestones risks failing `ng build`.
3. **Brittle Private-State Coupling Before M0 Refactoring:** `app.spec.ts` and `window-preview-3d.component.spec.ts` cast `WindowPreview3dComponent` to inspect private fields (`windowGroup`, `geometryDisposables`, `sashFrontGroup`, `widthGeometryCache`, etc.). If M0 extracts pure TypeScript domain/geometry/scene services, existing spec casts will break unless updated carefully or kept compatible until characterization passes are green.
4. **Inconsistent Global Mocks Across Specs:** `app.spec.ts` does not stub `IntersectionObserver` or `requestAnimationFrame`, whereas `window-preview-3d.component.spec.ts` does. Expanding characterization tests across multiple new spec files without a shared test setup helper risks cross-test pollution or unhandled async RAF callbacks in `jsdom`.
5. **Duplicated Logic & Unused Alias Surface:**
   - Validation/clamping constants (`DEFAULT_WIDTH_MM`, `MIN_WIDTH_MM`, etc.) and sash simplex math exist in both `app.ts` and `window-preview-3d.component.ts`.
   - `App` imports `@angular/core` only; `@angular/forms` is in `package.json` but unused; `WindowPreview3dComponent` retains unused `protected resetSashPositions()` and compatibility alias `WindowPreview3d`.

### Recommendations for P2 M0 Specification
1. **Gate M0 Step 0 on Clean Dependency Install & Baseline Run:**
   - Run `npm ci` (or `npm install`), `npm test -- --watch=false`, and `npm run build` first—and record exact baseline test count and `app.css` minified bundle size before writing or extracting anything.
2. **Write Pure Characterization Tests for `App` Domain Behavior First (No `TestBed` Needed):**
   - Add a dedicated characterization spec (e.g., `src/app/app-domain.characterization.spec.ts` or similar) exercising `new App()` directly for:
     - Pricing formula (`width * height * 0.015`), decimal inputs, and preset/sash price invariance.
     - Dimension validation differences (`onWidthInput`/`commitWidthInput` vs `width = ...` setter, whitespace `''`/`'   '`, `NaN`/`Infinity`, negative, clamp bounds).
     - Configuration state (`frameColor`, `glassType`, `widthInput`/`heightInput` divergence before `blur`).
     - Coupled sash constraints (`clampSashOpen`, `frontSashPercent`/`backSashPercent`, `maxFrontSashPercent`/`maxBackSashPercent`, half-percent rounding, `onFrontSashInput`/`onBackSashInput` imperative `target.value` clamping).
3. **Consolidate Reusable Test Harness Before Adding More 3D Characterization Specs:**
   - Extract `createFakeRenderer`, `createFakeEnvironment`, `MockResizeObserver`, `MockIntersectionObserver`, `mockAnimationFrames`, and scene-traversal helpers into a shared test-only utility (e.g., `src/testing/three-test-helpers.ts`) so `app.spec.ts`, `window-preview-3d.component.spec.ts`, and new characterization tests share identical deterministic mocks (including RAF and `IntersectionObserver` in `App` tests).
4. **Prefer Public / Scene-Graph Observables Over Private Cache Casts in New M0 Characterization Tests:**
   - Verify 3D behavior via `@Input` / `model()` signals, `windowGroup` traversal (`mesh.geometry` identity and `dispose` spies), `fake.renderSpy`, and `canvas` pointer/WebGL events so characterization tests remain valid across M1 service extraction.
5. **Keep Existing `docs/p17-independent-code-review.md` Unmodified & Defer Production Refactors to M1+:**
   - Preserve existing review artifacts and ensure M0 characterization tests pass against unmodified `app.ts` / `window-preview-3d.component.ts` before extracting pure domain services (pricing, validation, sash kinematics) or Three.js builders in M1.

---

## 10. Environment Readiness Verification Update

Following authorization to install the locked dependency tree in `C:\Users\sovan\Downloads\Code\windowcraft-ai1`, the full environment, build, test, and configuration checks were executed against baseline commit `475951b`. All original audit findings in Sections 1–9 above are retained verbatim; the actual post-`npm ci` verification results are recorded below.

### 10.1 Verdict: **READY FOR P2 M0**

- Locked dependencies installed cleanly via `npm ci` (`0` vulnerabilities, `0` lockfile/manifest changes).
- All **75** existing unit tests pass (`11` in `app.spec.ts`, `64` in `window-preview-3d.component.spec.ts`).
- Production build (`npm run build`) succeeds with exit code `0` and only the expected bundle/style budget warnings (`main` `875.72 kB`, `src/app/app.css` `7.05 kB`).
- No tracked files were modified (`git diff --name-only` and `git diff --check` are both empty).

### 10.2 Environment, Dependency Install, Test & Build Execution Results

| Check | Command | Exit Code | Actual Result |
|---|---|---:|---|
| Working Directory / Branch / `HEAD` | `(Get-Location).Path`, `git branch --show-current`, `git rev-parse --short HEAD` | `0` | `C:\Users\sovan\Downloads\Code\windowcraft-ai1` · `feature/p17-code-review` · `475951b` |
| Node.js / npm Versions | `node -v`, `npm -v` | `0` | Node `v22.23.5` · npm `10.9.9` |
| Lockfile Presence | `Test-Path package-lock.json` | `0` | `True` (`262,096` bytes) |
| Locked Install | `npm ci` | `0` | `added 301 packages, and audited 302 packages in 37s`, `found 0 vulnerabilities` |
| Unit Tests | `npm test -- --watch=false` | `0` | Vitest `v5.1.2`: `Test Files 2 passed (2)`, `Tests 75 passed (75)` (`src/app/app.spec.ts` 11 tests in 262ms; `src/app/window-preview-3d/window-preview-3d.component.spec.ts` 64 tests in 550ms; total 2.88s) |
| Production Build | `npm run build` | `0` | `main-NOUXYQPV.js` `875.72 kB` raw (`196.56 kB` transfer), `styles-5INURTSO.css` `0 bytes`; warnings: `bundle initial` `875.72 kB` vs `500.00 kB` budget (exceeded by `375.72 kB`), `src/app/app.css` `7.05 kB` vs `4.00 kB` budget (exceeded by `3.05 kB`, leaving `0.95 kB` before the `8 kB` error limit) |
| Git Whitespace & Tracked Diff | `git diff --check`, `git diff --name-only`, `git status --short` | `0` | Empty `git diff --check` and `git diff --name-only`; `git status --short` shows only `?? docs/` (`package.json` and `package-lock.json` unchanged) |

### 10.3 `src/testing/` Compilation & Production Bundle Analysis (`tsconfig.app.json`, `tsconfig.spec.json`, `angular.json`)

Inspecting the TypeScript configs, `angular.json`, `npx tsc -p <config> --listFilesOnly`, and `@angular/build:unit-test` (`node_modules/@angular/build/src/builders/unit-test/schema.json` & `test-discovery.js`) confirms a critical distinction for `src/testing/`:

1. **`tsconfig.app.json` WOULD compile `src/testing/*.ts`:**
   - `tsconfig.app.json` specifies `"compilerOptions": { "types": [] }`, `"include": ["src/**/*.ts"]`, and `"exclude": ["src/**/*.spec.ts"]`.
   - Verified via `npx tsc -p tsconfig.app.json --listFilesOnly`: only `src/main.ts`, `src/app/app.ts`, `src/app/app.config.ts`, `src/app/app.routes.ts`, and `src/app/window-preview-3d/window-preview-3d.component.ts` are currently compiled.
   - Any non-`.spec.ts` file placed under `src/testing/` (such as the earlier-suggested `src/testing/three-test-helpers.ts`) **matches `"src/**/*.ts"` and is NOT excluded by `"src/**/*.spec.ts"`**, so `ng build` will type-check and compile it with `"types": []`. If that helper references Vitest globals (`vi`, `expect`) without explicit imports, `ng build` will fail TypeScript compilation; if it imports `vitest` or `@angular/core/testing`, `ng build` compiles dev/test code into the application TypeScript program.
2. **Production Runtime Bundle (`angular.json`):**
   - `angular.json` configures `@angular/build:application` with entry `"browser": "src/main.ts"` and `"assets": [{ "glob": "**/*", "input": "public" }]`.
   - Unreferenced `src/testing/*.ts` files would be tree-shaken out of the runtime `dist/` JS bundle (`main-*.js`), **but** they still fail or pollute `tsconfig.app.json` compilation unless excluded or moved outside `src/`.
3. **Test Runner Discovery (`tsconfig.spec.json` & `@angular/build:unit-test`):**
   - `tsconfig.spec.json` has `"compilerOptions": { "types": ["vitest/globals"] }` and `"include": ["src/**/*.d.ts", "src/**/*.spec.ts"]`.
   - `@angular/build:unit-test` defaults `"include"` to `["**/*.spec.ts", "**/*.test.ts"]` relative to `projectSourceRoot` (`"sourceRoot": "src"` in `angular.json`). Naming a helper `*.spec.ts` inside `src/` would cause Vitest to execute it as a test suite (and fail if it defines no tests).

### 10.4 Recommended Zero-Config Test-Helper Placement & Naming Convention

To share test utilities across `app.spec.ts`, `window-preview-3d.component.spec.ts`, and new M0 characterization specs **with zero edits to `tsconfig.app.json`, `tsconfig.spec.json`, or `angular.json`**:

- **Placement:** Root-level `testing/` directory outside `src/` (e.g., `testing/three-preview.helper.ts`, `testing/browser-mocks.helper.ts`).
- **Naming:** `<topic>.helper.ts` (avoiding `.spec.ts` and `.test.ts`).
- **Import Discipline:** Explicitly `import { vi } from 'vitest'` inside `testing/*.helper.ts` rather than relying on ambient `vitest/globals` (since `testing/` sits outside `tsconfig.spec.json`'s `"include"` glob, while `tsconfig.json` imposes no `rootDir` restriction and `@angular/build:unit-test` + `tsc` follow relative imports from `src/**/*.spec.ts`).
- **Why Zero Config Changes Are Needed:**
  1. `tsconfig.app.json` (`"include": ["src/**/*.ts"]`) never sees `testing/*.helper.ts`, so `ng build` compilation and the `dist/` bundle remain 100% isolated.
  2. `@angular/build:unit-test` only scans `projectSourceRoot` (`src/`) for `**/*.spec.ts` / `**/*.test.ts`, so `testing/*.helper.ts` is never treated as a test suite.

### 10.5 Direct `App` Construction Feasibility in Vitest (`new App()`)

Inspection of `src/app/app.ts` confirms that **direct construction (`const app = new App()`) is feasible in Vitest with zero `TestBed` or Angular injection context**:

- **Why it works:** `App` has no constructor parameters, calls no `inject()`, `effect()`, `afterNextRender()`, `input()`, `model()`, or `viewChild()`, and initializes all 8 reactive fields inline with standalone `signal(...)` primitives from `@angular/core`.
- **Public Behaviour vs. Private Implementation Details:**
  - **Public API (characterize directly on `new App()` without type casts):**
    - State getters/setters: `width`, `height`, `widthInput`, `heightInput`, `frameColor`, `glassType`, `frontSashOpen`, `backSashOpen`.
    - Derived getters: `frontSashPercent`, `backSashPercent`, `maxFrontSashPercent`, `maxBackSashPercent`, `estimatedPrice`.
    - Public methods: `onWidthInput(rawValue)`, `commitWidthInput()`, `onHeightInput(rawValue)`, `commitHeightInput()`, `resetSashes()`, plus `onFrontSashInput(target)` / `onBackSashInput(target)` (which take an `HTMLInputElement`-shaped object in `jsdom` and imperatively normalize `target.value`).
  - **Private Implementation Details (do not couple characterization tests to these):**
    - Private signal fields (`_width`, `_height`, `_widthInput`, `_heightInput`, `_frameColor`, `_glassType`, `_frontSashOpen`, `_backSashOpen`), private helpers (`validateDimension`, `clampFinite`, `clampSashOpen`), and module constants (`DEFAULT_*`, `MIN_*`, `MAX_*`).
  - **Boundary Requiring `TestBed`:** `src/app/app.html` template bindings (`[max]`, `[attr.aria-valuemax]`, `[attr.aria-valuenow]`, `[attr.aria-valuetext]`, `[disabled]`, `.quote__number` `.toFixed(2)` formatting, `.window` attributes) and two-way `[(frontSashOpen)]` / `[(backSashOpen)]` synchronization with `WindowPreview3dComponent` still require `TestBed` integration tests.
