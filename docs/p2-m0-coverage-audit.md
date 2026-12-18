# WindowCraft 3D Configurator — P2 M0 Independent Baseline Coverage Audit

**Role:** independent QA engineer (not the implementer, not the P2 spec author)
**Worktree:** `C:\Users\sovan\Downloads\Code\windowcraft-ai2`
**Branch:** `feature/p17-qa-review`
**Baseline commit:** `475951beb55ea1842b17a15744cc69577d7bbc7d` — `Complete P1.7.1 sash interaction and accessibility fixes`
**Audit date:** 2026-12-06
**Inputs read:** `src/app/app.ts`, `app.html`, `app.spec.ts`, `window-preview-3d.component.ts`, `.html`, `.spec.ts`, `docs/p17.1-qa-report.md`, `docs/p17.1-regression-test-plan.md`

**Constraints observed:** no production code, existing test, dependency or configuration was modified; no test was added; nothing was committed, pushed, reset or cleaned; `docs/` was preserved; the backup stash was not listed-into or touched beyond `git stash list` (read-only).

---

## 1. Baseline verification (task 1)

| Check | Command | Result |
| --- | --- | --- |
| Working directory | `pwd` | `/c/Users/sovan/Downloads/Code/windowcraft-ai2` — correct |
| Branch | `git rev-parse --abbrev-ref HEAD` | `feature/p17-qa-review` — matches request |
| Commit | `git rev-parse HEAD` | `475951beb55ea1842b17a15744cc69577d7bbc7d` — matches expected `475951b` |
| Commit identity | `git log -1` | `2026-12-06 18:22:25 +0530 Complete P1.7.1 sash interaction and accessibility fixes` |
| Working tree | `git status --porcelain` | `?? docs/` only — P1.7.1 revision B is committed, no source edits pending |
| Stash | `git stash list` | `stash@{0}: On feature/p17-qa-review: Freebuff P1.7.1 verified revision B backup` — present, **not popped or dropped** |

The baseline is correct, so the audit proceeded. `docs/` is untracked by design (QA evidence), and matches the state reported in `docs/p17.1-qa-report.md` §1.

**Execution environment caveat (disclosed):** this worktree has no `node_modules`. To run the suite, a directory junction was created at `node_modules` → `C:\Users\sovan\Downloads\Code\windowcraft-3d-configurator\node_modules` (same `package.json`/lockfile, no install performed). The junction was removed at the end of the audit; `git status` returned to `?? docs/` only.

---

## 2. Test inventory (task 2)

Two spec files, 42 test declarations, **75 executed cases**. The component spec uses table-driven `it.each` for 7 of its 36 declarations, which is why the case count exceeds the declaration count.

| File | Declarations | Cases |
| --- | --- | --- |
| `src/app/app.spec.ts` | 5 plain `it` + 1 `it.each` (6 rows) | **11** |
| `src/app/window-preview-3d/window-preview-3d.component.spec.ts` | 29 plain `it` + 7 `it.each` (35 rows) | **64** |
| **Total** | **42** | **75** |

Identifiers below are used throughout this document.

### 2.1 `App` (A-series)

| ID | Test | Cases |
| --- | --- | --- |
| A1 | should create the app | 1 |
| A2 | renders WindowCraft title and initial estimate | 1 |
| A3 | passes initial configuration to `WindowPreview3dComponent` | 1 |
| A4 | synchronizes width, height, frameColor, glassType to 2D, 3D and quote | 1 |
| A5 | keeps 2D preview, 3D preview and estimate consistent for *label* | 6 (empty, non-numeric, zero, negative, below min, above max) |
| A6 | synchronizes sash sliders/reset with 3D sash positions without affecting price; native `max` + ARIA | 1 |

### 2.2 `WindowPreview3dComponent` (C-series)

| ID | Test | Cases |
| --- | --- | --- |
| C01 | WebGL fallback when renderer creation fails | 1 |
| C02 | fallback + partial-resource cleanup when init throws after renderer creation | 1 |
| C03 | ACESFilmic tone mapping, environment reflections, neutral studio lighting | 1 |
| C04 | default `SCENE_ENVIRONMENT_FACTORY` builds PMREM and disposes generator + room | 1 |
| C05 | default factory still disposes when generation throws | 1 |
| C06 | complete sliding assembly: structure, instancing, 6 424 triangles, 32 geometries | 1 |
| C07 | inner lips / tracks / sash seating / interlock across 5 sizes | 5 |
| C08 | handle and lock hardware proportional at min and large heights | 1 |
| C09 | angled camera + OrbitControls damping/bounds | 1 |
| C10 | non-default initial inputs applied once, single render | 1 |
| C11 | animation loop: no duplicate loops, stops when damping settles | 1 |
| C12 | resize updates projection/controls without synchronous render; coalescing; skip identical | 1 |
| C13 | custom zoom preserved on resize; mobile container refit | 1 |
| C14 | custom zoom tracked when fit distance equals zoomed distance | 1 |
| C15 | pause/resume on hidden tab and off-screen viewport | 1 |
| C16 | requires both visible tab and intersecting viewport | 1 |
| C17 | initial framing when 0×0 container gains size | 1 |
| C18 | framing stays pending at 0×0; `saveState` on first valid resize | 1 |
| C19 | `requestRender()` coalescing | 1 |
| C20 | pending rAF cancelled on destroy; late callback ignored | 1 |
| C21 | signal coalescing; unchanged effective values do not render | 1 |
| C22 | dimension rebuild: replaced/reused buckets, one disposal each, materials kept, controls alive | 1 |
| C23 | six cache slots populated with 32 unique geometries | 1 |
| C24 | bucket reuse per change kind (width-only, height-only ×3 bands, both) | 5 |
| C25 | exact hardware clamp boundaries at 343/344, 345/346, 491/492, 623/624 mm | 6 |
| C26 | live geometry bounded at 32 across 6 dimension toggles; dispose once on destroy | 1 |
| C27 | dimension sanitisation (NaN, zero, negative, below/above bounds, extreme aspect) | 7 |
| C28 | frame presets applied in place, no geometry rebuild | 5 |
| C29 | glass presets applied in place, no geometry rebuild | 4 |
| C30 | front/rear sashes move independently, hardware follows, zero rebuilds, reset | 1 |
| C31 | coupled handle-clearance/jamb limits and clearances at 300/1200/4000 mm | 3 |
| C32 | openings preserved across width resize; sashes inside jamb | 1 |
| C33 | drag via mocked raycast: controls locked, camera still, cancel/background restore | 1 |
| C34 | rear drag with real raycaster: button filter, multi-pointer isolation, `lostpointercapture`, edge-on | 1 |
| C35 | `webglcontextlost`/`restored`: no duplicate controls/listeners, environment replaced | 1 |
| C36 | destroy disposes environment, controls, loop, geometries, materials, observers, listeners, renderer | 1 |

---

## 3. Behaviour → test map (tasks 3 and 4)

Strength key: **Strong** = asserted with numbers/identities on the real object graph; **Adequate** = asserted at the DOM/state level but not exhaustively; **Indirect** = covered only as a side effect of another assertion.

### 3.1 Dimensions

| Production behaviour | Protected by | Strength |
| --- | --- | --- |
| Default 1200 × 1000 mm | A2, A3, C06 | Strong |
| App clamp 300–4000 / 300–3000 mm, fallback on non-numeric and empty | A5 (all 6 rows) | Strong |
| Component clamp to the same bounds, independent of App | C27 (7 rows), C06, A4 | Strong |
| App and component agree after clamping (2D, 3D, caption, price) | A5 asserts app value, preview input, 2D aspect, caption, price *and* 3D geometry parameters | Strong |
| Blur commit rewrites the input to the clamped value | A5 (tail of each row) | Adequate |
| Empty input falls back to default while typing | A5 row 1 | Adequate |
| Dimension change rebuilds only width/height buckets | C22, C24 (5 rows), C25 (6 rows) | Strong |
| Dimension change refits the camera and keeps controls usable | C22 (distance increases, controls identity, orbit still works) | Strong |
| Zero-size container defers framing until first real layout | C17, C18 | Strong |
| Openings survive a width change (percent, not millimetres) | C32 | Strong |
| Non-finite model values (`NaN`, `Infinity`) sanitised | C27 (NaN), A5 (non-numeric text) | Adequate |

### 3.2 Pricing

| Production behaviour | Protected by | Strength |
| --- | --- | --- |
| Formula `width × height × 0.015` | A2 (18 000.00), A4 (54 000.00), A5 (6 computed values) | Strong for the formula |
| Recomputed on every dimension change | A4, A5 | Strong |
| Displayed with exactly 2 decimals (`toFixed(2)`) | A2, A4, A5 — all integer-valued results | Adequate (format of *fractional* results unasserted) |
| Invariant to frame colour / glass type | A4 changes both and still expects the dimension-derived price | Indirect |
| Invariant to sash openings | A6 asserts 18 000.00 at 0/0 and at 65/35 | Strong |
| No duplicate/parallel price computation | A4 (DOM + component + 2D all agree) | Indirect |

### 3.3 Configuration options

| Production behaviour | Protected by | Strength |
| --- | --- | --- |
| Defaults Anthracite + Double Glazing reach the 3D component | A3 | Strong |
| Every frame preset maps to its exact PBR values (colour, metalness, roughness, clearcoat, clearcoatRoughness, envMapIntensity, and the same six for the mullion material) | C28 (5 rows) | Strong |
| Every glass preset maps to its exact values (colour, opacity, roughness, clearcoat, clearcoatRoughness, reflectivity, envMapIntensity) | C29 (4 rows) | Strong |
| Preset change mutates materials in place: no rebuild, no disposal, exactly one render | C28, C29 | Strong |
| Unknown preset falls back to the default preset without extra renders | C21 (final block) | Strong |
| 2D preview and caption reflect colour/glass (`data-frame`, `data-glass`, caption) | A4 | Strong |
| **`<select>` option lists, labels and ordering** | **none** | **None** |
| **Default selected option in the rendered DOM** | **none** | **None** |
| **Material change while a sash is open** | **none** (C28/C29 run at 0/0) | **None** |

### 3.4 Sash constraints

| Production behaviour | Protected by | Strength |
| --- | --- | --- |
| `front + back ≤ 1` for model writes, both orders | C31 (0.6/0.8 → 0.6/0.4), A6 (0.505/0.495) | Strong |
| Clamp to [0, 1] and to `1 − other` | C31 (−0.3, 1.4, 1.2), A6 | Strong |
| Slider native `max` = 100 − other, and `aria-valuemax` identical to it | A6 (100/100 → 65/100 & 35/35 → reset 100/100) | Strong |
| Slider `value`/`aria-valuenow` reflect the clamped percentage | A6 | Strong |
| Typing beyond the maximum clamps to the maximum | A6 (`backSlider.value = backMax + 5`) | Strong |
| Sash groups translate only; hardware/lock/keeper/interlock ride along; zero geometry rebuilds | C30 (world positions of pane, handle, lock, keeper, meeting stile) | Strong |
| Sashes stay inside jamb/track bounds at limit openings | C31 (3 widths × 3 opening states) | Strong |
| Handle clearance prevents grip/stile collision | C31 | Strong |
| Normalised openings preserved across width changes | C32 | Strong |
| Reset restores 0/0 and both maxima to 100 | A6, C30 | Strong |
| Pointer drag: hit-test, capture, controls lock, camera still, restore on up/cancel/lost capture | C33, C34 | Strong |
| Non-primary buttons rejected before hit-testing | C34 | Strong |
| Second pointer cannot steal an active drag | C34 | Strong |
| Near edge-on drag stays finite, bounded and opens | C34 (≈88.5°) | Adequate |
| **Drag-side clamp when the other sash is already 1.0** | **none** (model path only) | **None** |
| **Non-finite sash model values** | **none** | **None** |
| **`resetSashPositions()` no-op guard when already closed** | **none** | **None** |

### 3.5 Accessibility

| Production behaviour | Protected by | Strength |
| --- | --- | --- |
| Native `max` and `aria-valuemax` never diverge (P1.7.1 F-1) | A6 (asserts both, including the fractional case) | Strong |
| `aria-valuenow` equals the rendered value | A6 | Strong |
| Reset button disabled exactly at 0/0 and enabled when open | A6 | Strong |
| **`aria-valuetext` content** | **none** (live-checked in P1.7.1 §3.3 only) | **None** |
| **Visible percentage readouts (`.field__value`)** | **none** | **None** |
| **`#sashes-hint` text (max front/rear, combined 100 %)** | **none** | **None** |
| **2D preview `role="img"` + composed `aria-label`** | **none** | **None** |
| **Canvas `role="img"` + `aria-label`** | **none** | **None** |
| **Fallback `role="status"`** | **none** (only text content asserted) | Partial |
| **`aria-live="polite"` / `aria-atomic` on the price** | **none** | **None** |
| **`label[for]` ↔ input `id`, `aria-describedby` wiring** | **none** | **None** |
| **Keyboard operation of the range inputs** | **none** (browser-native; not jsdom-verifiable) | **None** |

### 3.6 Rendering lifecycle

| Production behaviour | Protected by | Strength |
| --- | --- | --- |
| Init order: renderer → scene/environment → camera/controls → lights → materials → geometry → listeners → observers → resize | C06, C09, C10 | Strong |
| Exactly one environment build and one initial render | C03, C10, C04 | Strong |
| rAF coalescing, one render per frame, no duplicate loops | C11, C19, C20 | Strong |
| Damping loop stops when settled | C11 | Strong |
| Resize updates aspect/projection/controls without a synchronous render | C12 | Strong |
| Identical dimensions + DPR skip redundant work | C12 (tail) | Strong |
| Custom zoom preserved across resize; reset restores fit | C13, C14 | Strong |
| Pause when tab hidden or container off-screen; resume only when both | C15, C16 | Strong |
| Deferred render survives combined visibility changes | C16 | Strong |
| Zero-size container deferred until non-zero layout | C17, C18 | Strong |
| Context loss: fallback, controls disabled, loop stopped, no renders | C35 | Strong |
| Context restore: environment rebuilt, old one disposed, no duplicate controls/listeners | C35 | Strong |
| Dimension change while custom-zoomed preserves zoom ratio | **none** | **None** |
| **Device pixel ratio** (`setPixelRatio(min(dpr, 2))`, DPR-change detection) | **none** | **None** |
| **Dimension change during an active sash drag** (drag cancelled, capture released) | **none** | **None** (only `clearWindowAssembly()` static reading) |
| **Context restore when the environment factory throws** | **none** | **None** |
| **Render throw during steady-state operation** | **none** (only the initial render, C02) | **None** |

### 3.7 Resource disposal

| Production behaviour | Protected by | Strength |
| --- | --- | --- |
| Every created geometry disposed exactly once | C22, C26, C36 | Strong |
| Replaced buckets disposed, reused buckets not disposed | C22, C24 (5 rows) | Strong |
| Instanced meshes disposed on every rebuild | C22 (each old instanced mesh exactly once) | Strong |
| Materials are long-lived: never disposed by a rebuild | C22, C28, C29 | Strong |
| Environment render target disposed on destroy and on restore | C04, C35, C36 | Strong |
| Default factory disposes PMREM generator + room scene, including on throw | C04, C05 | Strong |
| Controls disposed, listeners removed (7 canvas + 1 document), observers disconnected | C36 | Strong |
| Renderer disposed and context force-lost | C02, C36 | Strong |
| Partial-init failure cleans up everything already created | C02 | Strong |
| Pending rAF cancelled on destroy and late callback inert | C20 | Strong |
| **Destroy while a drag is active (capture released, controls restored)** | **none** | **None** |
| **Second `dispose()` is idempotent and does not double-dispose** | **none** | **None** |
| **Scene emptied / `scene === null` after destroy** | **none** (materials/geometries asserted, scene not) | Partial |
| **Repeated mount/destroy cycles leak nothing** | **none** (each test is a single fixture) | **None** |

### 3.8 Assembly and geometry

Covered densely by C06, C07 (5 sizes), C08, C23, C31, C32: 49 draw-call meshes, 34 instanced meshes, 119 logical instances, 6 424 triangles, 32 shared geometries, 6 materials, 24 mm interlock overlap, both z tracks, drainage slots clear of the inner lip, runners flush on track bases, hardware clamp bands. This is the strongest area of the suite and is the de-facto visual contract.

---

## 4. Missing characterisation coverage (task 5)

Ordered by the risk they create for P2 M0. Each gap is real: no existing test fails if the behaviour breaks.

| # | Area | Gap | Why it matters for P2 |
| --- | --- | --- | --- |
| G1 | Config options | The rendered `<select>` option lists (5 frame colours, 4 glass types), their order and their default selection are never asserted. | P2 adds configuration options; a dropped or renamed option in `app.html` passes all 75 tests today. |
| G2 | Pricing | Display formatting is only pinned for integer-valued totals. Fractional results (e.g. 1201 × 999 mm) and 6-digit totals are unasserted, as is the absence of separators/currency. | M0 pricing work will change the source of the number; without a format characterisation the *display* can regress silently. |
| G3 | Accessibility | `aria-valuetext`, the visible `.field__value` percentages, the `#sashes-hint` text, the 2D preview/canvas labels, the fallback `role="status"`, `aria-live` on the price, and `label[for]`/`aria-describedby` wiring are all untested. | The P1.7.1 deliverable was an accessibility fix; P2 will rework these controls. Only `max`/`aria-valuemax`/`aria-valuenow` are locked. |
| G4 | Sash + options interaction | Frame/glass changes while a sash is open are untested (C28/C29 run closed). | P1.7 regression plan R09 step 3 explicitly required this; an option change that rebuilt geometry would go unnoticed. |
| G5 | Lifecycle | A dimension change while the user is zoomed (custom zoom ratio across rebuild) is untested; C22 only checks the unzoomed refit. | Product configuration in P2 will change the model size while zoomed. |
| G6 | Lifecycle | A dimension change during an active sash drag is untested (`clearWindowAssembly()` → `cancelActiveSashDrag()` path). | A drag surviving a rebuild would hold a stale `startWorldX`/plane and could jump the sash. |
| G7 | Lifecycle | `devicePixelRatio` handling (`min(dpr, 2)`, DPR-change detection) is untested — jsdom reports 1 and no test varies it. | HiDPI sharpness is a visible quality attribute that P2 will not re-verify. |
| G8 | Lifecycle | Context restore where the environment factory throws (the `catch` in `handleContextRestored`) is untested. | Silent fallback path; a regression there would show a blank canvas with no error. |
| G9 | Disposal | Destroy during an active drag, idempotent second `dispose()`, and `scene === null` after destroy are untested. | P2 adds/removes preview instances; double-teardown is the realistic failure mode. |
| G10 | Sash | Pointer-path clamp at the boundary (rear at 1.0 → front drag must stay 0) is untested; only the model path (C31) is. | Drag is the primary interaction; a regression here violates the core invariant. |
| G11 | Sash | Non-finite sash model values and the `resetSashPositions()` no-op guard are untested. | P2 numeric plumbing may write undefined/NaN during product switches. |
| G12 | Integration | No test drives a pointer drag *through `App`*; A6 writes the model directly and C33/C34 bypass the parent. The App↔component `[(frontSashOpen)]` round-trip is therefore only tested model-to-model. | If P2 changes the binding strategy, the 3D-drag→slider sync has no executable contract. |
| G13 | Dimensions | Whitespace trimming, `Infinity`/`-Infinity` strings and in-progress raw text (model clamps live, field keeps raw until blur) are untested. | Small, but these are deliberate behaviours a refactor can lose. |
| G14 | Pricing | No table of `(width, height) → price`; only three distinct totals exist. | A pricing-engine refactor needs a behavioural table, not a single formula. |

---

## 5. Behaviours that cannot be reliably verified in jsdom (task 6)

| # | Behaviour | Why jsdom cannot establish it |
| --- | --- | --- |
| J1 | Actual WebGL output: shaders, ACES tone mapping result, PMREM/RoomEnvironment reflections, transmittance, anti-aliasing | Renderer is a stub; `PMREMGenerator.prototype.fromScene` is mocked in C04/C05. Nothing rasterises. |
| J2 | Native `<input type="range">` value sanitisation and keyboard stepping | jsdom does not implement the HTML range value-sanitisation algorithm (clamping `value` to `max`). A6 passes because the component rewrites `target.value`; the browser's own clamp — the P1.7.1 F-1 fix — is only proven in a real browser. |
| J3 | Real pointer capture: implicit release, `lostpointercapture` delivery, capture during `pointercancel` | jsdom has no `setPointerCapture`; C33/C34 replace it with spies, so ordering and implicit-release semantics are invented by the harness. |
| J4 | Real touch / multi-touch / pen: pointer coalescing, `touch-action`, gesture arbitration with `OrbitControls` | Synthetic `PointerEvent`s only; no two-finger gesture was ever produced. (Carried from P1.7.1 §6.) |
| J5 | Observer and frame timing: real `ResizeObserver`/`IntersectionObserver` delivery, foreground-window resize, background-tab rAF throttling | Both observers are mocked; rAF is stubbed with a manual queue; the preview tab was backgrounded during live checks. |
| J6 | Layout and CSS: container sizing, canvas pixel size, 2D preview aspect ratio and caption clipping, responsive behaviour | `clientWidth`/`clientHeight` and `getBoundingClientRect` are `Object.defineProperty` fakes. |
| J7 | GPU memory and true leak-freedom | `dispose()` call counts are observable; actual buffer/texture release and `renderer.info.memory` are not. |
| J8 | Real `webglcontextlost`/`webglcontextrestored` semantics (whether `preventDefault` restores the context at all) | C35 dispatches synthetic `Event`s on a canvas with no context. |
| J9 | Assistive-technology announcements, focus order, keyboard reachability of the canvas | No accessibility tree, no AT; only attribute presence is checkable statically. |
| J10 | Visual correctness/regression of the 3D scene and frame rate | No image comparison and no GPU; performance is unmeasured. |
| J11 | Cross-browser behaviour (Firefox/Safari), HiDPI and mobile viewports | Chromium-only live checks; jsdom otherwise. |

---

## 6. Recommended characterisation tests (task 7)

Rules applied: no test below re-asserts something an existing test already pins. Each is cheap (DOM/state level), named as a behaviour, and written so it fails on the *specific* regression it guards. Suggested placement in existing files; do not add new spec files.

| # | Add to | Behaviour to characterise | Assertions (minimum) | Guards |
| --- | --- | --- | --- | --- |
| R1 | `app.spec.ts` | Configuration option surface | For each `<select>`: option count, ordered `value`s, and the selected default (`Anthracite`, `Double Glazing`); changing a select updates `data-frame`/`data-glass` and the caption | G1 |
| R2 | `app.spec.ts` | Sash readout consistency | After front 65 / rear 35: `.field__value` texts are `65%`/`35%`, `aria-valuetext` contains the percentage **and** its max, `#sashes-hint` contains `front 65%`/`rear 35%`; after reset all read `100`-max | G3 |
| R3 | `app.spec.ts` | Accessibility contract (attribute-level) | 2D preview `role="img"` and label composing width × height × colour × glass; canvas `role="img"` + non-empty label; fallback `role="status"`; quote `aria-live="polite"` + `aria-atomic="true"`; every input has a `label[for]`; width/height inputs reference their hints | G3 |
| R4 | `app.spec.ts` | Price table + display format | 4–5 pinned `(width, height, expectedText)` rows including one fractional product and one 6-digit total, chosen after recording the current output; plus invariance to frame colour and glass type at fixed dimensions | G2, G14 |
| R5 | `app.spec.ts` | Dimension input in-progress contract | Whitespace-padded `" 1200 "` is accepted on commit; `"Infinity"` falls back to the default; while typing an out-of-range value the model/preview/price clamp immediately but the field keeps the raw text until blur | G13 |
| R6 | `app.spec.ts` | Sash state survives dimension edits | At front 45 / rear 25, change width 1200 → 2400: percentages, both slider maxima, `.field__value` and the price (new value) stay mutually consistent; reset still works | G4/G12 margin |
| R7 | component spec | Option change with a sash open | With front at 0.6, apply each frame colour and glass type: zero geometry disposal, zero rebuild, sash `position.x` unchanged, exactly one render per change | G4 |
| R8 | component spec | Dimension change while custom-zoomed | Zoom with `dollyIn`, then change width: zoom **ratio** (distance / new fit distance) is preserved, azimuth/elevation unchanged, one rebuild | G5 |
| R9 | component spec | Dimension change during an active drag | Start a real-raycaster drag, then change width: `activeSashDrag === null`, `releasePointerCapture` called for that pointer, `controls.enabled === true`, no sash jump | G6 |
| R10 | component spec | Pointer-path boundary clamp | With rear at 1.0 (model write), drag front 80 px: front stays exactly 0, rear stays 1, controls restored | G10 |
| R11 | component spec | Non-finite sash inputs | `frontSashOpen = NaN`, `backSashOpen = Infinity` → both clamp to 0, `front + back ≤ 1`, finite sash positions; calling `resetSashPositions()` at 0/0 schedules no render | G11 |
| R12 | component spec | DPR handling | With `devicePixelRatio` mocked to 3, init/resize calls `setPixelRatio(2)`; changing only DPR re-applies it; unchanged DPR + unchanged size does not | G7 |
| R13 | component spec | Restore failure path | Context lost → environment factory throws on restore → `unavailable()` true, fallback visible, no second set of listeners, renderer disposed once | G8 |
| R14 | component spec | Teardown edge cases | Destroy while dragging releases the active pointer capture and re-enables controls before teardown; after destroy `scene` is `null` and a second `dispose()` does not throw or double-dispose | G9 |

**Structural recommendation (not a new test):** split the bundled C34 into separate `it` blocks — button filter, second pointer, `lostpointercapture`, edge-on — as already noted in `docs/p17.1-qa-report.md` F-5. A failure there currently cannot be localised, and P2 will touch this code.

**Deliberately not recommended** (would duplicate existing coverage): another dimension-clamp table, another preset-value table, another rAF-coalescing test, another geometry-cache-slot assertion, another "camera does not move during drag" test, or a repeat of the native-`max`/`aria-valuemax` equality already pinned by A6.

---

## 7. Actual test run (task 8)

Command (no install, project builder as configured):

```
npx --no-install ng test --watch=false
```

Actual output (`docs/evidence/p2-m0-baseline-committed.log`):

```
✔ Building... Application bundle generation complete. [5.681 seconds]
 RUN  v5.1.2 C:/Users/sovan/Downloads/Code/windowcraft-ai2
 ✓  windowcraft-3d-configurator  src/app/app.spec.ts (11 tests) 282ms
 ✓  windowcraft-3d-configurator  src/app/window-preview-3d/window-preview-3d.component.spec.ts (64 tests) 583ms

 Test Files  2 passed (2)
      Tests  75 passed (75)
   Duration  2.28s
```

A second run with `--reporters=verbose` confirmed the same **75/75**, one line per case, with no skipped, todo or flaky tests and no console output from the suite. Per-test timings ranged 3–64 ms (slowest: A1 64 ms, A2 51 ms, C26 26 ms — all environment/setup dominated, none near a timeout).

**Verified by execution, not inferred:** baseline is green at `475951b` with no source modifications. No warning, deprecation or stderr line was produced by either run.

---

## 8. Remaining risks before P2 implementation (task 9)

| # | Risk | Severity | Evidence | Mitigation |
| --- | --- | --- | --- | --- |
| K1 | The suite hard-codes 3D structure totals (49 meshes, 34 instanced, 119 instances, 6 424 triangles, 32 geometries, 6 materials). Any legitimate P2 addition of parts or finish detail fails 4+ tests at once, inviting a bulk loosening of the constants. | Medium | C06, C23, C26, C30 | Decide the structural budget before coding; when it changes, update the constants in one reviewed commit with the new expected counts, never by removing the assertions. |
| K2 | Tests reach private state through `as unknown as PreviewInternalState`, sometimes with **string-keyed** cache access (`state.widthGeometryCache!['sashRail']`). Renaming a field yields `undefined`, and an `undefined === undefined` comparison passes silently. | Medium | C22, C24, C26, C30, C32 | Prefer typed cache fields or add an explicit "slot is defined" assertion in new tests; treat cache renames as test-visible API changes. |
| K3 | Pricing is characterised by three totals only; the P2 pricing engine is the largest planned change and has no behavioural table or display-format pin. | High | A2, A4, A5 | Add R4 **before** the engine changes. |
| K4 | The configuration surface is larger than its tests: option lists, defaults and captions are template-level and unasserted, while the preset *maps* are densely asserted. Tests protect the model, not the UI that feeds it. | High | A3/A4 vs G1 | Add R1 before adding options. |
| K5 | Accessibility behaviour beyond three ARIA value attributes is untested; the P1.7.1 deliverable could regress during P2 UI work with a green suite. | High | A6 alone | Add R2 and R3; keep the live ARIA check in the release checklist. |
| K6 | Only one environment (jsdom + one Chromium session) is covered. Visual, GPU, DPR, touch and keyboard behaviour have no automated guard. | Medium | J1–J11 | Keep the P1.7.1 live-check list as a manual gate; consider a screenshot baseline for the 3D preview when P2 changes materials. |
| K7 | The App↔3D sash round-trip is only exercised model-to-model; a binding/API change in P2 could break 3D-drag→slider sync without a failing test. | Medium | A6, C33/C34 | Add an App-level drag integration assertion (cheap: dispatch pointer events on the App's canvas, assert slider `value`/`aria-valuenow`). |
| K8 | Known open defects are outside the suite's guard: F-2 (drag-direction sign flip near dead-on) and F-6 (upstream `OrbitControls` `TypeError` with concurrent non-touch pointers). | Low | P1.7.1 report §7 | Keep as documented known issues; do not "fix" them by weakening the edge-on test. |
| K9 | Foreground-resize and background-throttling behaviour is still NOT TESTED (P1.7.1 §6), yet P2 will likely change layout and container sizing. | Medium | C12–C18 use mocks | Re-run the live resize checks after any layout change. |
| K10 | 75 tests run in ~2.5 s, so per-test cost is negligible; the real ceiling is the shared harness (stubbed renderer, mocked observers). New tests should extend `setupComponent`, not fork it. | Low | suite timing | — |

**No blocking defect in the current baseline.** The suite is green, fast, and — for geometry, lifecycle and disposal — unusually strong. Its weaknesses are concentrated exactly where P2 M0 will work: configuration surface, pricing presentation, and accessibility wiring.

---

## 9. Verdict and limits

**Baseline status: verified and green** — branch `feature/p17-qa-review`, commit `475951b`, working tree clean apart from untracked `docs/`, 75/75 tests passing, stash intact.

**Coverage verdict: ADEQUATE as a safety net, INCOMPLETE as a specification for P2 M0.** Geometry construction, cache economics, render scheduling, visibility handling and teardown are characterised to a level that will catch real regressions. Dimensions are well covered at both layers. Configuration options, pricing presentation and accessibility are covered only at the model/material level, with the user-facing contract (options, formatting, ARIA text and wiring) unasserted.

**Recommended order before P2 implementation starts:** R4 and R1 (pricing + option surface), then R2/R3 (accessibility contract), then R7/R8/R9 (sash×option, zoom×resize, drag×resize). R5, R6, R10–R14 are low-cost hardening that can land alongside.

**Limits of this audit:**

- Only the worktree's own sources and docs were read. The P2 M0 implementation specification is not present in this repository (`../p2-m0-implementation-spec.md` lives outside it), so the recommendations above are keyed to the eight areas named in the request rather than to specific spec sections. If the spec is added to the worktree, this mapping can be tightened.
- Coverage was audited by reading every test and mapping assertions to behaviours, plus one executed run; no mutation or coverage-instrumentation run was performed (that would require a configuration change, which was out of scope).
- Nothing in this audit was cross-checked against Antigravity's or Claude's conclusions by design; findings are derived only from the code, the tests and the executed results.

**No production code, test, dependency or configuration was changed. No test was added. Nothing was committed or pushed. No stash entry was popped or dropped.**
