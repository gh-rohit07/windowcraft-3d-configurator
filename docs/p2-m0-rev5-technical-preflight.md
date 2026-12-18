# WindowCraft P2 M0 — Revision 5 Technical Feasibility Preflight

- **Date:** 2026-12-06
- **Working Directory:** `C:\Users\sovan\Downloads\Code\windowcraft-ai1`
- **Branch:** `feature/p17-code-review`
- **Baseline Commit (`HEAD`):** `475951beb55ea1842b17a15744cc69577d7bbc7d` (`Complete P1.7.1 sash interaction and accessibility fixes`)
- **Evaluated Specification:** `C:\Users\sovan\Downloads\Code\windowcraft-ai3\p2-m0-implementation-spec-rev5.md`
- **Scope:** Read-only feasibility preflight using ephemeral probes (all temporary probes deleted and baseline verified clean). Zero edits to production code, existing tests, dependencies, or configuration.

---

## Executive Verdict: **CONDITIONALLY READY (3 Specification Corrections Recommended Before M0 Execution)**

1. **Root-Level Helper Layout (`testing/*.helper.ts` -> `src/app/characterisation/*.spec.ts`):** **VERIFIED FEASIBLE.** Temporary probes confirmed Vitest import resolution, explicit `import { vi } from 'vitest'`, TypeScript type-checking under `tsconfig.spec.json`, non-discovery of `*.helper.ts` by `@angular/build:unit-test`, and 100% exclusion from `tsconfig.app.json` and `dist/` with zero config edits.
2. **Angular Test Runner & Fingerprint Fallback (§6.7):** **`--include` and `--exclude` are BOTH supported, BUT §6.7's fallback has a discovery gap.** Running `--include src/app/characterisation/pricing-fingerprint.spec.ts` runs it individually, **it does NOT exclude it from `npm test -- --watch=false`** (which scans `src/**/*.spec.ts`). If the `< 10.0 s` runtime gate fails, a `*.spec.ts` file inside `src/` cannot be excluded from `npm test -- --watch=false` without changing `angular.json` (prohibited). Two zero-config compliant alternatives are verified below.
3. **Characterization Feasibility (Task 3):**
   - **INT-01:** **Feasible** (`[(frontSashOpen)]` / `[(backSashOpen)]` propagates pointer drag to `#frontSashOpen`; aiming at `(400, 160)` on `600×320` hits `sash-front` via real `THREE.Raycaster` with zero new private reads).
   - **OPT-02:** **Requires correction** — `applyFrameColor` and `applyGlassType` no-op when re-applying the current preset (`Anthracite` / `Double Glazing`), so `expect(fake.renderSpy).toHaveBeenCalledTimes(1)` will fail on 2 of 9 cases unless primed to a non-default preset first (matching existing tests at lines 1777 and 1877–1880).
   - **SES-03:** **Requires correction** — `handleResize(false)` early-returns when `Math.min(devicePixelRatio || 1, 2) === lastDevicePixelRatio`, so Row 2 ("changing only DPR and resizing re-applies `setPixelRatio(2)`") will fail if starting DPR is already `>= 2` (must transition from below cap, e.g. `1` or `1.5`, to `3`).
   - **SES-01:** **Feasible with timing/clamp constraints** — `OrbitControls.dollyIn()` is public in Three.js `0.187.0`, but `raf.flushAll()` must settle damping before rebuild, `dollyIn` scale must stay inside `[0.35, 3.5]` (e.g. `0.6`), and measuring post-rebuild `fitDist` cleanly uses `resetCameraFraming()` (already in §10.2) rather than an unlisted private read on `baselineFitDistance`.
   - **SES-05:** **Feasible with narrow-read note** — `OrbitControls.dispose()` calls `this.disconnect()` without altering `enabled`, so capturing `controlsRef` before `fixture.destroy()` verifies `controlsRef.enabled === true`; however, invoking a second `dispose()` requires adding `dispose` to §10.2's narrow private-read list because `ComponentFixture.destroy()` runs `DestroyRef` callbacks once.

---

## Task 1 — Root-Level Helper Compatibility (`testing/*.helper.ts`)

### Temporary Probes Used (Created, Measured, and Deleted)
1. `testing/_preflight-probe.helper.ts` — contained `// M0-HELPER-MARKER-PREFLIGHT`, explicit `import { vi } from 'vitest'`, `PREFLIGHT_HELPER_MARKER`, and `createPreflightSpy(label)`.
2. `src/app/characterisation/_preflight-probe.spec.ts` — imported `../../../testing/_preflight-probe.helper` and asserted marker equality and `vi.fn()` call tracking.

### Verification Results

| Check | Exact Command | Exit Code | Measured Result |
|---|---|---:|---|
| Application TS exclusion | `npx tsc -p tsconfig.app.json --noEmit --listFiles \| Select-String -Pattern "windowcraft-ai1/(src\|testing)/"` | `0` | Listed only the 5 app source files (`main.ts`, `app.ts`, `app.config.ts`, `app.routes.ts`, `window-preview-3d.component.ts`). Zero `testing/` or `characterisation/` paths. |
| Spec TS compilation & explicit `vitest` import | `npx tsc -p tsconfig.spec.json --noEmit --listFiles \| Select-String -Pattern "windowcraft-ai1/(src\|testing)/"` | `0` | Compiled `testing/_preflight-probe.helper.ts` and `src/app/characterisation/_preflight-probe.spec.ts` with zero TypeScript errors. |
| Test discovery (`*.helper.ts` ignored) | `npx --no-install ng test --list-tests` | `0` | Discovered `src\app\app.spec.ts`, `src\app\characterisation\_preflight-probe.spec.ts`, `src\app\window-preview-3d\window-preview-3d.component.spec.ts`. Did **not** discover `testing/_preflight-probe.helper.ts`. |
| Vitest import resolution & execution | `npx --no-install ng test --watch=false --include src/app/characterisation/_preflight-probe.spec.ts` | `0` | `Test Files 1 passed (1)`, `Tests 1 passed (1)` (`4ms` test, `2.09s` Vitest duration). |
| Production build & `dist/` exclusion | `npm run build` followed by `Get-ChildItem dist -Recurse -File \| Select-String -Pattern "M0-HELPER-MARKER-PREFLIGHT\|computeProbe"` | `0` | Build output unchanged (`main-NOUXYQPV.js` `875.72 kB`, `styles-5INURTSO.css` `0 bytes`, `app.css` `7.05 kB`). `dist-marker-hits:0`. |

**Task 1 Conclusion:** Revision 5 §7.3 gates 1, 2, and 3 pass cleanly with zero configuration changes.

---

## Task 2 — Angular Test Runner & Revision 5 §6.7 Fingerprint Fallback

### CLI Flag Verification (`@angular/build:unit-test`, Angular 22.3.0)

Inspected `npx --no-install ng test --help` and `node_modules/@angular/build/src/builders/unit-test/test-discovery.js` (`L26`, `L42-L75`, `L217-L261`) and verified empirically:

| Capability | Exact Command Tested | Exit Code | Observed Behaviour |
|---|---|---:|---|
| `--include` (individual spec in `src/`) | `npx --no-install ng test --watch=false --include src/app/characterisation/_preflight-probe.spec.ts` | `0` | Runs only the specified spec (`1 passed`, `0.876s` build, `2.09s` Vitest). |
| `--exclude` (workspace-relative or `src/`-relative) | `npx --no-install ng test --list-tests --exclude src/app/characterisation/_preflight-probe.spec.ts` and `--exclude app/characterisation/_preflight-probe.spec.ts` | `0` | Both forms exclude the probe (`normalizePattern` strips `src/` prefix). Execution with `--exclude` ran `75 passed (75)` (`2.85s`). |
| Default complete suite | `npm test -- --watch=false` | `0` | Runs all `**/*.spec.ts` and `**/*.test.ts` under `src/` (`app.spec.ts` + `window-preview-3d.component.spec.ts` = `75 passed`). |
| `--include` on spec outside `src/` | `npx --no-install ng test --watch=false --include ../testing/_preflight-outside.spec.ts` | `0` | Runs the outside-`src/` spec individually (`1 passed`, `0.937s` build, `1.61s` Vitest) while `npm test -- --watch=false` ignores `testing/`. |
| Standalone Node 22 TS (§6.11) | `node --input-type=module -e "const m = await import('./testing/_preflight-node-probe.helper.ts'); console.log(JSON.stringify(m.computeProbe(2, 3)));"` | `0` | Prints `{"sum":5}` cleanly via Node 22.23.5 built-in type-stripping (emits a benign `MODULE_TYPELESS_PACKAGE_JSON` warning to stderr). |

### Gap in Revision 5 §6.7 Fallback Command
Revision 5 §6.7 specifies:
> *"Keep FP-01 and FP-02 as a separate mandatory verification command, not part of the default suite: `npx --no-install ng test --watch=false --include src/app/characterisation/pricing-fingerprint.spec.ts`"*

- **Running separately vs. excluding from default suite:** `--include` only selects which files to run **in that invocation**. Because `src/app/characterisation/pricing-fingerprint.spec.ts` is inside `src/` and ends in `.spec.ts`, **the default command `npm test -- --watch=false` automatically discovers and executes it** (`angular.json` / builder default `include: ["**/*.spec.ts", "**/*.test.ts"]`).
- Excluding a `src/**/*.spec.ts` file from `npm test -- --watch=false` without passing `--exclude` on every run would require editing `angular.json` (`test.options.exclude`), which is **prohibited** in M0.

### Recommended Compliant Alternatives (Zero Config Changes)
If the §6.7 `< 10.0 s` runtime gate fails and FP-01/FP-02 must be excluded from `npm test -- --watch=false`:
1. **Recommended Option A (Vitest under `testing/`):** Place `pricing-fingerprint.spec.ts` outside `src/` at `testing/pricing-fingerprint.spec.ts` (instead of `src/app/characterisation/pricing-fingerprint.spec.ts`).
   - `npm test -- --watch=false` discovers only `src/**/*.{spec,test}.ts` and **automatically excludes** `testing/pricing-fingerprint.spec.ts`.
   - Separate mandatory command: `npx --no-install ng test --watch=false --include ../testing/pricing-fingerprint.spec.ts` (empirically verified: exit `0`, `1.61s`).
2. **Option B (Standalone Node 22 Runner — §6.11):** Omit `pricing-fingerprint.spec.ts` entirely and assert FP-01/FP-02 pass criteria directly against `testing/pricing-grid.helper.ts` via `node --input-type=module -e "..."` (empirically verified: exit `0`).

---

## Task 3 — Characterization Feasibility Audit Against Baseline Source

### 3.1 `INT-01`: App-to-3D Pointer Interaction Round Trip
- **Verdict:** **FEASIBLE (Gate Passes Cleanly).**
- **Source Evidence:**
  - `src/app/app.html#L210-L217` binds `[(frontSashOpen)]="frontSashOpen"` and `[(backSashOpen)]="backSashOpen"` to `<app-window-preview-3d>`.
  - `src/app/window-preview-3d/window-preview-3d.component.ts#L614-L688` & `#L1973-L1995`: pointer drag calls `setInteractiveSashOpen` -> `this.frontSashOpen.set(clamped)`, propagating back into `App._frontSashOpen`, `frontSashPercent`, `#frontSashOpen.value`, and `aria-valuenow` on `fixture.detectChanges()`.
  - At default `1200 × 1000` framing (`CAMERA_DEFAULT_DIRECTION` azimuth `22°`, elevation `10°`, target `(0,0,0)`), `sashFront` spans `x ∈ [-0.012, +0.532]` m, `y ∈ [-0.435, +0.435]` m. A `PointerEvent` at `(clientX: 400, clientY: 160)` on a `600×320` canvas intersects `sashFront` via real `THREE.Raycaster` without raycaster stubs or **any** new private-state reads.
- **Note for Implementation:** Unlike `app.spec.ts`, `app.slider-characterisation.spec.ts` must install `MockIntersectionObserver`, `mockAnimationFrames()`, `canvas.getBoundingClientRect()`, and pointer-capture stubs (all provided by the §7.2 helpers).

### 3.2 `OPT-02`: Material Changes While a Sash Is Open
- **Verdict:** **ASSERTION WILL FAIL ON 2 OF 9 CASES UNLESS PRIMED FIRST.**
- **Source Evidence (`window-preview-3d.component.ts#L760-L782`, `#L954-L1000`):**
  - `applyFrameColor` (`L960`) returns `false` when `this.appliedFramePreset === preset`; `effect()` (`L767`) only calls `this.requestRender()` if `applyFrameColor` returns `true`.
  - `applyGlassType` (`L987`) behaves identically (`return false` when `this.appliedGlassPreset === preset`).
- **Failure Mechanism:** Component defaults are `'Anthracite'` and `'Double Glazing'`. If `OPT-02`'s `it.each` tables iterate over all 5 frame presets and all 4 glass presets from default state and assert `expect(fake.renderSpy).toHaveBeenCalledTimes(1)` ("exactly one render per change"), the `'Anthracite'` and `'Double Glazing'` rows are no-ops and will record **0 renders**!
- **Recommended Correction:** Mirror `window-preview-3d.component.spec.ts#L1777` and `#L1877-L1880`: prime `'Anthracite'` -> `'White'` (and `'Double Glazing'` -> `'Tinted Solar Glass'`) and flush/clear spies before applying the target preset under test.

### 3.3 `SES-03`: Meaningful DPR Transitions Below and Above the Cap
- **Verdict:** **ROW 2 WORDING WILL FAIL IF INITIAL DPR IS `>= 2`.**
- **Source Evidence (`window-preview-3d.component.ts#L1915-L1934`):**
  ```ts
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  if (
    !forceRender &&
    width === this.lastViewportWidth &&
    height === this.lastViewportHeight &&
    pixelRatio === this.lastDevicePixelRatio
  ) {
    return false;
  }
  ```
- **Failure Mechanism:** `lastDevicePixelRatio` stores the **clamped** value (`2` when `devicePixelRatio` is `2` or `3`). If a test initializes with `DPR >= 2`, then changes `window.devicePixelRatio` to `3` (or `4`) without resizing the container, `pixelRatio === this.lastDevicePixelRatio` (`2 === 2`), so `handleResize(false)` early-returns `false` at `L1922` and **never calls `setPixelRatio(2)`**.
- **Recommended Correction:** Specify exact DPR transitions in Row 2: start below cap (e.g. `DPR = 1` or `1.5`), clear spies, change `DPR` to `3` (constant `600×320` size), trigger `ResizeObserver` -> assert `setPixelRatio(2)`. (Optionally add a cap-to-cap transition `2 -> 3` verifying no redundant `setPixelRatio` / `render`, and a `2 -> 1.5` drop verifying `setPixelRatio(1.5)`.)

### 3.4 `SES-01`: Custom Zoom Preservation Across Geometry Rebuilds
- **Verdict:** **FEASIBLE WITH TIMING, SCALE, AND `fitDist` MEASUREMENT ADJUSTMENTS.**
- **Source Evidence:**
  - Verified `node_modules/three/examples/jsm/controls/OrbitControls.js#L652` and `OrbitControls.d.ts#L264`: `controls.dollyIn(dollyScale)` is a public method (`this._dollyIn(dollyScale); this.update();`).
  - `window-preview-3d.component.ts#L2233-L2242`: `updateCameraFraming(false)` computes `zoomRatio = currentDistance / this.baselineFitDistance` and clamps `distance` to `[Math.max(0.35, fitDist * 0.35), Math.max(3.5, fitDist * 3.5)]`.
- **Nuances / Failure Risks:**
  1. `raf.flushAll()` **must** run after `dollyIn()` (to settle `OrbitControls` damping and set `hasCustomZoom = true`) AND after `setInput('width', ...)` + `detectChanges()` + `whenStable()`.
  2. `dollyIn` scale must stay inside `[0.35, 3.5]` (e.g., `0.6`) so `updateCameraFraming(false)` does not clamp the zoom ratio.
  3. Computing post-rebuild `distance / fitDist` without reading unlisted private `baselineFitDistance` works cleanly by calling `state.resetCameraFraming()` afterward (matching existing `C14` at `L1049`) to observe the unzoomed `fitDist` at the new width.

### 3.5 `SES-05`: Teardown During Active Drag and Idempotent Disposal
- **Verdict:** **FEASIBLE WITH TWO IMPLEMENTATION NOTES.**
- **Source Evidence:**
  - `window-preview-3d.component.ts#L2476-L2556`: `dispose()` calls `this.cancelActiveSashDrag()` (`L2489`), which releases pointer capture (`L2188`) and sets `this.controls.enabled = true` (`L2195`) before `this.controls.dispose()` + `this.controls = null` (`L2504-L2505`).
  - Verified `node_modules/three/examples/jsm/controls/OrbitControls.js#L538-L542`: `OrbitControls.dispose()` only calls `this.disconnect()` and does **not** overwrite `this.enabled`.
  - Geometry/material sets are cleared in `disposeGeometries()` (`L2467`) and `dispose()` (`L2536`), so a second `dispose()` call does zero double-disposals and does not throw.
- **Implementation Notes:**
  1. Capture `const controlsRef = state.controls!` **before** `fixture.destroy()`, then assert `controlsRef.enabled === true` afterward (`state.controls` itself is `null` post-destroy).
  2. `ComponentFixture.destroy()` only invokes `DestroyRef.onDestroy` callbacks once; calling `dispose()` a second time requires invoking `(fixture.componentInstance as unknown as { dispose(): void }).dispose()`. Add `dispose` to Revision 5 §10.2's narrow private-read register alongside `scene`.

---

## Task 4 — Cleanup & Final Baseline Verification

All temporary probe files and empty probe directories (`testing/`, `src/app/characterisation/`) were removed before running the final checks:

| Check | Exact Command | Exit Code | Measured Result |
|---|---|---:|---|
| Unit Tests (complete default suite) | `npm test -- --watch=false` | `0` | `Test Files 2 passed (2)`, `Tests 75 passed (75)` (`app.spec.ts`: 11 tests, `250ms`; `window-preview-3d.component.spec.ts`: 64 tests, `531ms`; Vitest duration `2.07s`, Angular build `2.962s`). |
| Production Build | `npm run build` | `0` | `main-NOUXYQPV.js` `875.72 kB` (`196.56 kB` transfer), `styles-5INURTSO.css` `0 bytes`; expected warnings: `bundle initial` (`875.72 kB` vs `500.00 kB`), `src/app/app.css` (`7.05 kB` vs `4.00 kB`). |
| Git Whitespace Check | `git diff --check` | `0` | Empty output. |
| Tracked File Diff | `git diff --name-only` | `0` | Empty output (zero tracked files modified, including `package.json` and `package-lock.json`). |
| Git Working Tree Status | `git status --short` | `0` | `?? docs/` only. |
| Pre-existing Docs & `node_modules` | `Get-ChildItem docs`, `Test-Path node_modules` | `0` | Preserved `p17-independent-code-review.md`, `p2-m0-technical-readiness.md`, `p2-m1-technical-design-proposal.md` (+ this report); `node_modules` intact (`True`). |
