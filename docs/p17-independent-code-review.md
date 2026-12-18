# WindowCraft 3D Configurator — P1.7 Independent Code Review

- **Repository / Working Directory:** `C:\Users\sovan\Downloads\Code\windowcraft-ai1`
- **Branch:** `feature/p17-code-review`
- **Reviewed Commit (`HEAD`):** `933ea26dc6a51e437ae67a2e498600434b081136` (`Complete P1.7 interactive sliding sash functionality`) vs. baseline `d207d00`
- **Reviewer Role:** Independent Senior Angular & Three.js Code Reviewer

---

## Executive Assessment

**Overall Readiness: Conditionally Ready (Approve with Recommended Follow-up Fixes)**

Commit `933ea26` implements dual independent sliding sashes (`frontSashOpen`, `backSashOpen`) cleanly without breaking the P1.6 performance architecture. Transform-only updates via `THREE.Group.position.x` preserve all 32 cached `BufferGeometry` instances, 34 `InstancedMesh` objects, 49 renderable scene meshes, 6 persistent materials, coalesced `requestAnimationFrame` scheduling, and custom camera zoom tracking. Independent verification of the geometry math confirms the jamb stops, `SASH_HANDLE_CLEARANCE` (`0.021 m`), normalized `[0, 1]` simplex invariant (`front + back <= 1`), and reparented `meeting-stile` clearances (`1.0 mm` from center track ribs in `Y`, `0.75 mm` behind `sash-front` in `Z`) hold across `300 mm`, `1200 mm`, and `4000 mm` widths.

No **Critical** or **High** blockers were found. However, independent inspection identified **4 Medium** and **3 Low** findings across multi-pointer drag handling, grazing-angle drag projection, accessibility (`aria-valuemax`), hover/cursor behavior, and unit-test fidelity (`raycaster.intersectObjects` mocking).

> **Execution Scope Note:** Running `npm --prefix C:\Users\sovan\Downloads\Code\windowcraft-ai1 test -- --watch=false` exited with code `1` because `node_modules` is not installed in `windowcraft-ai1` (`Error: Could not find the '@angular/build:unit-test' builder's node package`), and dependency installation is prohibited in this review. Every code and math claim below was verified directly by static and geometric inspection of the repository source files.

---

## Area-by-Area Verification Summary

| Review Area | Status | Notes |
|---|---|---|
| Angular signal models & state sync | Sound (1 low cleanup note) | `model<number>(0)` + `untracked()` writeback avoids signal loops cleanly |
| Sash movement math & limits | **No defects found** | Verified exact bounds at `300`, `1200`, and `4000 mm` widths |
| Meeting-stile reparenting & clearances | Sound (1 minor visual note) | Strictly non-intersecting vs. `track-rib`, `sash-front`, and `lock-keeper` |
| Handle, lock, and keeper alignment | Sound | Keeper and seals abut cleanly at `x_local = sashWidth / 2 - 0.021` |
| Raycaster drag & `OrbitControls` isolation | **Needs fixes (2 Medium, 1 Low)** | Multi-pointer clobbering, oblique-angle plane math, missing `pointerleave`/button guard |
| Pointer capture & disposal cleanup | Sound | Capture flags match in `addEventListener` / `removeEventListener` |
| P1.6 geometry cache & performance | **No defects found** | Zero allocations/disposals during sash movement; matrix update is localized |
| Responsive UI & accessibility | **Needs improvement (1 Medium, 1 Low)** | Dynamic `aria-valuemax` missing on coupled sliders; 2D CSS preview static |
| Automated test quality & coverage | **Needs strengthening (1 Medium, 1 Low)** | Pointer drag test mocks `raycaster.intersectObjects`; misses standoff/reverse-sync specs |

---

## Detailed Findings

### Medium Severity Findings

#### M1. Multi-pointer `pointerdown` during an active sash drag clobbers `activeSashDrag` and leaks pointer capture
- **Location:** `src/app/window-preview-3d/window-preview-3d.component.ts#L600-L638`
- **Evidence:**
  ```ts
  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (
      event.button !== 0 ||
      untracked(this.unavailable) ||
      !this.canvas ||
      ...
    ) {
      return;
    }
    const hit = this.raycastSashTarget(event);
    if (!hit) {
      return;
    }
    ...
    this.activeSashDrag = { ... };
  ```
  `handlePointerDown` does not check `if (this.activeSashDrag !== null)` before starting a new drag.
- **Reproduction Steps:**
  1. Touch or press primary pointer (`pointerId: 1`) on `sash-front` to begin dragging.
  2. Before releasing `pointerId: 1`, press a second finger (`pointerId: 2`, `button: 0`) on `sash-back`.
  3. `activeSashDrag` is overwritten with `pointerId: 2` while `pointerId: 1` still holds capture via `setPointerCapture(1)`. Subsequent `pointerup` for `pointerId: 1` is ignored (`event.pointerId !== this.activeSashDrag.pointerId`), or if pointer #2 hits empty background, `handlePointerDown` allows propagation while `controls.enabled` is `false`.
- **Recommended Fix:**
  At the start of `handlePointerDown`, guard an active drag:
  ```ts
  if (this.activeSashDrag !== null) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  ```

#### M2. Fixed `Z`-plane intersection (`intersectDragPlane`) amplifies drag sensitivity and freezes near edge-on orbit angles
- **Location:** `src/app/window-preview-3d/window-preview-3d.component.ts#L649-L666`, `#L2069-L2081`
- **Evidence:**
  ```ts
  if (Math.abs(this.raycaster.ray.direction.z) < 0.05) {
    return null;
  }
  this.dragPlane.setComponents(0, 0, 1, -planeZ);
  return this.raycaster.ray.intersectPlane(this.dragPlane, this.dragPointScratch);
  ```
  Because `OrbitControls` leaves horizontal azimuth unconstrained (`[-Infinity, +Infinity]`), users can rotate `80°–90°` to a side-profile view of the jamb.
  - Between `~78°` and `~87°` (`|ray.direction.z| ∈ [0.05, 0.2]`), `deltaX` scales by `1 / |ray.direction.z|` (up to `20×`), turning tiny pointer movements into instant `0% -> 100%` snaps.
  - At `|ray.direction.z| < 0.05` (or when the pointer crosses the plane horizon where `t < 0`), `intersectDragPlane` returns `null`, freezing the sash mid-drag while `OrbitControls` stays disabled.
- **Reproduction Steps:**
  1. Orbit the 3D window ~85° horizontally so you are looking almost edge-on at a jamb.
  2. Grab `sash-front` and move the pointer horizontally by a few pixels: the sash jumps aggressively or stops updating cleanly once `|ray.direction.z| < 0.05`.
- **Recommended Fix:**
  Either project screen-space pixel deltas onto the window's projected horizontal `X` axis in NDC/world space at the drag plane (clamping extreme grazing scale), or intersect with a plane containing world `X` whose normal faces the camera in `YZ` (`normal = (0, camDir.y, camDir.z).normalize()`) so `dot(ray.direction, normal)` never collapses at high horizontal azimuth angles.

#### M3. Coupled range sliders expose static `max="100"` / `aria-valuemax` even when the opposing sash restricts available travel
- **Location:** `src/app/app.html#L115-L147`, `src/app/app.ts#L100-L110`
- **Evidence:**
  ```html
  <input
    id="frontSashOpen"
    class="field__range"
    type="range"
    min="0"
    max="100"
    step="1"
    [value]="frontSashPercent"
    (input)="onFrontSashInput($any($event.target))"
    aria-describedby="sashes-hint"
  />
  ```
  When `backSashPercent` is `60`, `#frontSashOpen` still declares `max="100"` and has no dynamic `aria-valuemax`. Keyboard/screen-reader users hear `min 0, max 100` while ArrowRight stops accepting values above `40`, with no ARIA feedback explaining why it clamped at `40%`.
- **Reproduction Steps:**
  1. Set Rear sash opening to `60%`.
  2. Focus `#frontSashOpen` with a keyboard or screen reader and press `ArrowRight` past `40`: ARIA value range still announces `100` instead of the remaining `40%` travel.
- **Recommended Fix:**
  Preserve the `0–100` visual slider scale if preferred, or bind `[attr.aria-valuemax]="100 - backSashPercent"` on `#frontSashOpen` and `[attr.aria-valuemax]="100 - frontSashPercent"` on `#backSashOpen` (along with an `aria-live="polite"` hint or remaining-travel readout).

#### M4. Pointer drag unit test bypasses real `THREE.Raycaster` hit-testing and omits key interaction cases
- **Location:** `src/app/window-preview-3d/window-preview-3d.component.spec.ts#L2058-L2074`, `#L2156-L2262`
- **Evidence:**
  - `L2187` stubs `vi.spyOn(state.raycaster, 'intersectObjects')`, so unit tests never verify that real Three.js raycasting hits `InstancedMesh` / `Mesh` children inside `sashFrontGroup` / `sashBackGroup` using real NDC coordinates and `updateMatrixWorld(true)`.
  - Only `sash-front` dragging is tested; `sash-back` dragging, coupled clamping during 3D drag (`drag` hitting `1 - other`), non-primary mouse buttons (`button: 2`), and `lostpointercapture` are untested.
  - `assertNoIntersectionsAndInBounds` (`L2058-L2060`) checks `handle-grip` (`halfWidth = 0.005 m`) against `sash-front`, but omits `handle-standoff` (`HANDLE_STAND_RADIUS_BASE = 0.0052 m`, the widest handle sub-part entering `sash-front`'s `Z` plane) and omits asserting `lock-keeper` non-intersection against `sash-front`.
- **Recommended Fix:**
  Add at least one real un-mocked raycast drag test targeting projected screen coordinates of `sash-front` and `sash-back`, add `handle-standoff` and `lock-keeper` `Box3.intersectsBox` checks in `assertNoIntersectionsAndInBounds`, and cover right-click (`button: 2`) and `lostpointercapture`.

---

### Low Severity Findings

#### L1. Unconditional hover raycasting during active mouse drags and missing `pointerleave` cursor cleanup
- **Location:** `src/app/window-preview-3d/window-preview-3d.component.ts#L670-L672`, `#L808-L812`
- **Evidence:**
  - In `handlePointerMove`, when `!this.activeSashDrag`, `this.raycastSashTarget(event)` runs recursively across both sash groups on every `pointermove`—even when `event.buttons !== 0` (e.g., while the user is actively dragging `OrbitControls` to orbit/pan). Passing over a sash mid-orbit unnecessarily performs ray intersections and temporarily flips `canvas.style.cursor` to `'ew-resize'`.
  - No `pointerleave` listener is registered on `canvas`, so moving the pointer off the canvas directly from a sash can leave `'ew-resize'` set on `canvas.style.cursor`.
- **Recommended Fix:**
  Guard the hover check with `if (event.buttons !== 0)` -> `this.updateCanvasCursor(false, false); return;`, and add/remove a `pointerleave` handler that resets `this.updateCanvasCursor(false, false)` when `!this.activeSashDrag`.

#### L2. Minor component/lifecycle cleanup gaps (`appliedFrontOpen`/`appliedBackOpen`, unused `protected resetSashPositions`)
- **Location:** `src/app/window-preview-3d/window-preview-3d.component.ts#L1940-L1951`, `#L2377-L2391`; `src/app/app.spec.ts#L249-L309`
- **Evidence:**
  - `resetSashPositions()` (`L1940-L1951`) is `protected` inside `WindowPreview3dComponent`, has no caller in `window-preview-3d.component.html`, and is invoked only via private test casts (`window-preview-3d.component.spec.ts#L1989`). Meanwhile `App.resetSashes()` (`app.ts#L112-L115`) resets `_frontSashOpen`/`_backSashOpen` directly.
  - `dispose()` (`L2377-L2391`) resets `closedSashOffsetX` and `maxSashTravelM` to `0`, but leaves `appliedFrontOpen` / `appliedBackOpen` unreset.
  - `app.spec.ts` tests UI -> 3D propagation (`L269-L308`), but does not test reverse two-way binding (when `preview.frontSashOpen.set(...)` from 3D drag updates `#frontSashOpen.value` and `%` readout in `App`).
- **Recommended Fix:**
  Reset `this.appliedFrontOpen = 0; this.appliedBackOpen = 0;` in `dispose()`, either wire `resetSashPositions()` as public API or remove the unused method if host signals own reset, and add a reverse-binding assertion in `app.spec.ts`.

#### L3. Static 2D CSS preview diverges from interactive 3D sash state, and `app.css` approaches the `8 kB` style budget error limit
- **Location:** `src/app/app.html#L164-L197`; `src/app/app.css#L183-L231`; `angular.json#L39-L43`
- **Evidence:**
  - The dashboard renders both a 2D CSS figure (`.window`, `.sash--fixed`, `.sash--sliding`) and the 3D preview stacked vertically; adjusting the sash sliders moves the 3D sashes while the 2D schematic remains stationary.
  - `angular.json#L40-L43` enforces `anyComponentStyle` `maximumWarning: "4kB"`, `maximumError: "8kB"`. With 49 added CSS lines in `app.css` (now 472 lines total), `app.css` sits close to the `8 kB` build error limit.
- **Recommended Fix:**
  Optionally reflect `frontSashOpen`/`backSashOpen` on the 2D CSS figure (or clarify its caption), and consolidate duplicate styles / move shared rules to `src/styles.css` if adding further UI styling to `app.css`.

---

## Independent Verification of Key Calculations & Areas With No Defects

1. **Movement & Collision Limits (`Lmax` and Simplex Constraint) — Verified Clean:**
   - Constants: `FRAME_PROFILE = 0.060`, `JAMB_REVEAL_WIDTH = 0.008`, `MEETING_STILE_OVERLAP = 0.024`, `SASH_PROFILE = 0.026`, `HANDLE_PLATE_WIDTH = 0.016`, `SASH_HANDLE_CLEARANCE = 0.013 + 0.008 = 0.021 m`.
   - Formula verification:
     - **`300 mm`:** `trackSpan = 0.164`, `sashWidth = 0.094`, `closedSashOffsetX = 0.035`, `Lmax = 0.164 - 0.094 - 0.021 = 0.049 m`. Positive valid travel exists.
     - **`1200 mm`:** `trackSpan = 1.064`, `sashWidth = 0.544`, `closedSashOffsetX = 0.260`, `Lmax = 0.499 m`.
     - **`4000 mm`:** `trackSpan = 3.864`, `sashWidth = 1.944`, `closedSashOffsetX = 0.960`, `Lmax = 1.899 m`.
   - At any `(uFront, uBack)` satisfying `0 <= uFront`, `0 <= uBack`, `uFront + uBack <= 1`:
     - `xFrontLeft - xBackHandlePlateRight = (0.021 + Lmax) - (uFront + uBack) * Lmax - 0.021 = (1 - uFront - uBack) * Lmax >= 0`. Both jamb bounds (`[-trackSpan / 2, +trackSpan / 2]`) and handle clearance hold with zero collision. (`handle-standoff` at radius `0.0052` sits another `2.8 mm` further clear.)

2. **Reparented `meeting-stile` & `lock-keeper` Bounds — Verified Clean:**
   - Reparented inside `sash-back` at `localX = closedSashOffsetX = sashWidth / 2 - 0.012`, `localZ = TRACK_OFFSET_Z + INTERLOCK_WORLD_Z = 0.0145 - 0.00025 = 0.01425`.
   - World `Z` bounds: `meeting-stile` and `meeting-stile-cap` (`depth = 0.006`) span `[-0.00325, +0.00275]`; `meeting-stile-seal` (`depth = 0.0055`) spans `[-0.0030, +0.0025]`; `lock-keeper` spans `[-0.0035, +0.0030]`. All strictly clear `sash-front` (`zMin = +0.0035`) by `>= 0.5 mm`.
   - *(Note: Shifting `meeting-stile` forward by `0.25 mm` leaves a sub-millimetre `0.25 mm` gap from `sash-back` at `z = -0.0035` so strict `Box3.intersectsBox` checks remain `false`; negligible visually.)*
   - World `Y` bounds: `interlockHeight = sashHeight - (0.009 + 0.001) * 2 = sashHeight - 0.020` leaves a strict `1.0 mm` vertical clearance from both center track ribs (`|y| >= sashHeight / 2 - 0.009`) across `300 mm`–`3000 mm` heights.

3. **Geometry Cache, Disposal & P1.6 Regressions — Verified Clean:**
   - `ensureStaticGeometries`, `ensureWidthGeometries`, `ensureHeightGeometries`, `ensureHandleProfileGeometries`, `ensureLockProfileGeometries`, and `ensurePaneGeometry` still own the exact same 32 `BufferGeometry` instances inside `geometryDisposables`. Sash movement never invokes `rebuildWindowGeometry()`, `clearWindowAssembly()`, or `updateCameraFraming()`.

---

## Commands Executed

| Command | Exit Code | Result |
|---|---:|---|
| `git -C C:\Users\sovan\Downloads\Code\windowcraft-ai1 status --short --branch` | `0` | Clean working tree on `feature/p17-code-review` |
| `git -C C:\Users\sovan\Downloads\Code\windowcraft-ai1 log -n 5 --oneline` | `0` | Verified `HEAD` is `933ea26` on top of `d207d00` |
| `git -C C:\Users\sovan\Downloads\Code\windowcraft-ai1 show --stat 933ea26` | `0` | Verified 7 modified files (`940 insertions(+), 29 deletions(-)`) |
| `npm --prefix C:\Users\sovan\Downloads\Code\windowcraft-ai1 test -- --watch=false` | `1` | Blocked: `node_modules` not installed in `windowcraft-ai1` (`Cannot find '@angular/build:unit-test'`) |
