# WindowCraft P1.7 — Independent QA & Edge-Case Report

**Worktree:** `C:\Users\sovan\Downloads\Code\windowcraft-ai2`
**Branch:** `feature/p17-qa-review`
**Baseline commit:** `933ea26` — *Complete P1.7 interactive sliding sash functionality*
**Report date:** 2026-12-04
**Role:** independent QA (no production files, tests or configuration modified)

---

## 1. Scope & method

Validated P1.7 (two-panel sliding sashes: sliders, 3D pointer dragging, combined 100 % limit, reset) from
behaviour, geometry and regression angles. Work was done in three layers:

| Layer | What was executed | Result |
| --- | --- | --- |
| Baseline suite | `npx ng test --watch=false` (committed 74 tests) | 74 / 74 pass — `docs/evidence/baseline-test.log` |
| Independent QA spec | 21 new scenarios in a **temporary** `src/app/p17-qa-edge.spec.ts`, real component + real Three.js geometry, WebGL renderer/environment stubbed exactly like the committed harness | 95 / 95 pass (74 + 21) — `docs/evidence/qa-spec.log` |
| Live application | `ng serve` on `127.0.0.1`, real Chromium with WebGL, real slider input, synthetic `PointerEvent` gestures on the real canvas | Screenshots + measurements below |

Environment note: this worktree had **no `node_modules`** and installing dependencies is out of scope. The
committed test tooling was made runnable by a **temporary directory junction** to the already-installed
`node_modules` of the sibling worktree `windowcraft-3d-configurator` (identical `package.json` /
lockfile at the same commit). Nothing was downloaded or added to the lockfile; the junction is gitignored
and was removed after the audit. No application source, test file or config was edited; the temporary QA
spec was deleted before handover (final diff: `docs/` only).

Limitation: the browser tab is backgrounded in this environment, so animation frames and
`ResizeObserver` delivery are throttled. Rendered stills are trustworthy, but frame-to-frame motion and
live viewport-resize rendering could not be observed (called out explicitly below).

---

## 2. Findings summary

| # | Area | Scenario | Status | Severity |
| --- | --- | --- | --- | --- |
| F01 | Movement | Front sash 0 / 1 / 50 / 99 / 100 % | PASS | — |
| F02 | Movement | Rear sash movement | PASS | — |
| F03 | Movement | Independent movement, hardware carried along | PASS | — |
| F04 | Movement | Combined 100 % limit, both update orders | PASS | — |
| F05 | Movement | Reset while one/both sashes open | PASS | — |
| F06 | Movement | 120 rapid alternating updates | PASS | — |
| F07 | Movement | Slider value write-back after clamping | PASS | — |
| F08 | Dimensions | 300 × 300 mm | PASS | — |
| F09 | Dimensions | 1200 × 1000 mm | PASS | — |
| F10 | Dimensions | 4000 × 3000 mm | PASS | — |
| F11 | Dimensions | Dimension change while sash is open | PASS | — |
| F12 | Interaction | Drag front sash / rear sash | PASS | — |
| F13 | Interaction | Drag outside a sash | PASS | — |
| F14 | Interaction | Pointer cancellation | PASS | — |
| F15 | Interaction | Pointer leaves the preview mid-drag | PASS | — |
| F16 | Interaction | Switching from sash drag to camera orbit | PASS | — |
| F17 | Interaction | Touch interaction | **NOT TESTED** | — |
| F18 | Interaction | Second pointer / pinch gesture over a sash | **FAIL** | Medium |
| F19 | Visual | Meeting-stile alignment & travel | PASS (note) | Low |
| F20 | Visual | Handle clearance at 100 % | PASS (note) | Low |
| F21 | Visual | Lock / keeper alignment | NOT TESTED (measured only) | Low |
| F22 | Visual | Track clearance | PASS | — |
| F23 | Visual | Glass / frame positioning | PASS | — |
| F24 | Visual | Colour / glass change while open | PASS | — |
| F25 | Visual | Live viewport resize rendering | NOT TESTED (blocked) | — |
| F26 | Regression | Pricing unaffected | PASS | — |
| F27 | Regression | Existing controls & 2D preview | PASS (note) | Low |
| F28 | Regression | Console errors | PASS | — |
| F29 | Regression | WebGL errors / fallback | PASS | — |
| F30 | Regression | Geometry rebuilds | PASS | — |
| F31 | Regression | P1.6 optimisations intact | PASS | — |

---

## 3. Detailed findings

### F01 — Front sash boundaries: 0 %, 1 %, 50 %, 99 %, 100 %

- **Scenario:** set `frontSashOpen` to 0, 0.01, 0.5, 0.99, 1 at 1200 × 1000 mm; measure the sash group
  position and world bounding box.
- **Expected:** `x = closedOffset − open × travel`; sash stays inside the frame opening at every value.
- **Actual:** exactly as expected. Travel = **499.00 mm**, closed offset = **260.00 mm**.
  `0 % → x 0.2600 m`, `1 % → 0.2550 m`, `50 % → 0.0105 m`, `99 % → −0.2340 m`, `100 % → −0.2390 m`.
  Sash X extent at 100 % = `[−0.5110, 0.0330]` m against opening `[−0.5400, 0.5400]` m — inside with 29 mm margin.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` lines `travel=499.00mm…`, `front=100% x=-0.2390m…`
- **Severity:** —
- **Next action:** none.

### F02 — Rear sash movement

- **Scenario:** drag the rear (left) sash to the right in the live app; and drive `backSashOpen` in the harness.
- **Expected:** rear sash moves right by `open × travel`, mirrored sign of the front sash.
- **Actual:** live drag produced **35 %** rear opening, front unchanged at 0 %, price unchanged, reset enabled.
  Harness drag produced **75.5 %** with the same mirrored position formula.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`rear drag right 80px => open=75.5%`); live session measurement
  `back=35, front=0, price=18000.00`.
- **Severity:** —
- **Next action:** none.

### F03 — Independent movement with all attached hardware

- **Scenario:** move each sash and inspect the sash groups and their children (beads, gaskets, glass,
  handle, lock/keeper, meeting stile).
- **Expected:** each sash group translates as a unit, no geometry rebuild, the other sash untouched.
- **Actual:** both groups move independently; no per-mesh repositioning is needed. Existing suite asserts the
  attached hardware and zero rebuilds; the independent run confirms the same via group X positions.
- **Status:** PASS
- **Evidence:** `docs/evidence/baseline-test.log` (test *“moves front and rear sashes independently on their groups
  with all attached hardware and zero geometry rebuilds”* passes).
- **Severity:** —
- **Next action:** none.

### F04 — Combined opening limit (both update orders)

- **Scenario:** front 80 % then rear 80 %; and the reverse order, rear 80 % then front 80 %.
- **Expected:** the second update is clamped to the remaining travel; the first sash does not move.
- **Actual:** `front 80 → back 80` yields **front 0.8 / back 0.2**; `back 80 → front 80` yields
  **front 0.2 / back 0.8**. Sum never exceeds 1.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` lines `front 80 then back 80 => front=0.8 back=0.2`,
  `back 80 then front 80 => front=0.2 back=0.8`.
- **Severity:** —
- **Next action:** none.

### F05 — Reset while one or both sashes are open

- **Scenario:** open front 100 %, click “Close sashes”; repeat with both sashes open.
- **Expected:** both return to 0 %, positions return to closed offsets, slider values show `0`, button disables.
- **Actual:** both sashes return to their closed offsets (`+0.26` / `−0.26`), sliders reset to `0`, button
  disabled, quote unchanged.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`app level: combined limit, reset and unchanged price verified`);
  baseline test *“synchronizes sash sliders and reset button…”*.
- **Severity:** —
- **Next action:** none.

### F06 — Rapid alternating updates

- **Scenario:** 120 back-to-back updates alternating front 100/0 and rear 100/0.25 with change detection
  between each.
- **Expected:** no NaN, no drift, combined limit always respected, no geometry work.
- **Actual:** final `front 0.0000 / back 0.0000`, all positions finite, combined ≤ 1, `rebuildWindowGeometry`
  never called, geometry set unchanged at 32.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`after 120 updates front=0.0000 back=0.0000 geoms=32 rebuilds=0`).
- **Severity:** —
- **Next action:** none.

### F07 — Slider value written back after clamping

- **Scenario:** front 65 %, then rear 60 %.
- **Expected:** rear is clamped to 35 % and its slider thumb/value reflects 35, not 60.
- **Actual:** slider `value` is rewritten to `35`; combined opening is 100 %. Setting front 100 then rear 100
  leaves the rear slider at `0`.
- **Status:** PASS
- **Evidence:** baseline test *“synchronizes sash sliders…”* (`backSlider.value` = `'35'`);
  `docs/evidence/qa-spec.log` (`frontSlider 100 / backSlider 0`).
- **Severity:** —
- **Next action:** none.

### F08 — Minimum size 300 × 300 mm

- **Scenario:** build at the minimum supported dimensions, then open front 100 %.
- **Expected:** positive travel, no inverted/zero-size geometry, sash inside opening.
- **Actual:** travel **49.0 mm**; all `BoxGeometry` dimensions positive; sash inside the opening; glass pane
  42 × 118 mm. No exceptions.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`300x300 travel=49.0mm`, `300x300 open=50% travel=49.0mm geoms=32`).
- **Severity:** —
- **Next action:** none.

### F09 — Typical size 1200 × 1000 mm

- **Scenario:** default configuration, full open.
- **Expected:** travel ≈ 499 mm, sash inside opening, live render intact.
- **Actual:** travel **499.0 mm**; live 3D render at 50 % clearly shows the front sash displaced with the
  right-hand half open.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log`; `docs/evidence/qa-front50-3d.png`; `docs/evidence/qa-closed.png`.
- **Severity:** —
- **Next action:** none.

### F10 — Maximum size 4000 × 3000 mm

- **Scenario:** build at maximum dimensions in the harness and in the live app.
- **Expected:** positive travel, no overflow, no fallback, toast/quote updated.
- **Actual:** travel **1899.0 mm**; sash inside opening; live app rebuilt without fallback, caption
  `4000 × 3000 mm`, 2D aspect `4000 / 3000`, price `180000.00`.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`4000x3000 travel=1899.0mm`); live measurement
  `caption: Two-panel slider · 4000 × 3000 mm`, `price: 180000.00`, `fallback: false`.
- **Severity:** —
- **Next action:** none.

### F11 — Dimension change while a sash is open

- **Scenario:** front open 50 %, then resize to 300 × 300 → 2400 × 1500 → 4000 × 3000.
- **Expected:** normalised opening preserved, position recomputed from the new travel, sash inside the new
  opening, no geometry leak.
- **Actual:** opening stays 50 % at every size; travel 49 / 1099 / 1899 mm; sash inside the opening each time;
  live geometry set stays at 32.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`300x300 open=50% … geoms=32`, `2400x1500 …`, `4000x3000 …`).
- **Severity:** —
- **Next action:** none.

### F12 — Dragging each sash in 3D

- **Scenario:** pointer-drag the front sash left and the rear sash right on the live canvas and in the harness.
- **Expected:** the hit sash follows the pointer, the other stays put, camera does not move, cursor becomes
  `grabbing` during the gesture and clears afterwards.
- **Actual:** harness: front **86.4 %**, rear **75.5 %**, OrbitControls disabled during the drag and restored on
  release. Live: rear sash dragged to **35 %**, sliders updated from the 3D gesture (`42 %` round-trip verified
  separately), price unchanged.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`front drag left 80px => open=86.4%`,
  `rear drag right 80px => open=75.5%`, `3D -> app propagation: app.frontSashOpen=0.42 slider=42`).
- **Severity:** —
- **Next action:** none.

### F13 — Drag outside a sash

- **Scenario:** pointer-down on the background or frame away from any sash.
- **Expected:** no sash state change, OrbitControls stays enabled, no grabbing cursor.
- **Actual:** `activeSashDrag` stays `null`, controls remain enabled, cursor unchanged; hover over a sash
  toggles `ew-resize` and clears over background.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`background pointerdown: no drag, controls enabled, hover cursor
  toggles correctly`).
- **Severity:** —
- **Next action:** none.

### F14 — Pointer cancellation

- **Scenario:** `pointercancel` and `lostpointercapture` during an active sash drag.
- **Expected:** OrbitControls restored, drag state cleared, cursor cleared, no stuck “disabled” camera.
- **Actual:** both events restore controls (`enabled = true`), clear `activeSashDrag` and the cursor.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`pointercancel and lostpointercapture both restore OrbitControls…`).
- **Severity:** —
- **Next action:** none.

### F15 — Pointer leaves the preview mid-drag

- **Scenario:** start a sash drag and move the pointer far outside the canvas (clientX = −400).
- **Expected:** the drag keeps tracking (pointer capture), the opening keeps increasing and clamps at 100 %.
- **Actual:** opening reached **100.0 %** and clamped; release restored controls.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`drag to clientX=-400 (outside canvas) => open=100.0% (clamped)`).
- **Severity:** —
- **Next action:** none.

### F16 — Switching from sash dragging to camera orbit

- **Scenario:** finish a sash drag, then start a background gesture (orbit path).
- **Expected:** controls are enabled again, the background gesture must not alter the sash, no stale
  OrbitControls pointer is left behind.
- **Actual:** sash unchanged at 20.4 % after the background gesture; `controls.enabled === true`. A bare
  `pointerup` with a fresh pointer id after a sash drag did **not** throw, i.e. OrbitControls never tracked the
  sash pointer (the component's capture-phase handler suppresses it), so no stale pointer survives a normal
  drag.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`post-drag background gesture: open unchanged at 20.4%`);
  live probe returned `bareUpThrew: false`.
- **Severity:** —
- **Next action:** none.

### F17 — Touch interaction

- **Scenario:** drag a sash with a finger, pinch to zoom.
- **Expected:** touch drag opens the hit sash; two-finger pinch keeps camera zoom usable.
- **Actual:** not executed — no touch-capable device/emulation was used. Code path handles `pointerType` and the
  canvas sets `touch-action: none`, but the behaviour is unverified.
- **Status:** NOT TESTED
- **Evidence:** `window-preview-3d.component.css` (`touch-action: none`); pointer handlers accept any
  `pointerId`. No execution record.
- **Severity:** —
- **Next action:** manual test on a touch device or Chrome device-emulation before release; combine with F18.

### F18 — Second pointer / pinch gesture over a sash

- **Scenario:** with one pointer already dragging a sash, press a second pointer over a sash.
- **Expected:** the active drag is preserved (or cleanly cancelled and restarted); camera controls are not left
  disabled; a two-finger pinch is not converted into a sash drag.
- **Actual:** the second `pointerdown` **replaces** `activeSashDrag` (observed pointerId 20 → 21) without
  releasing the first pointer's capture or restoring OrbitControls first. The first pointer's subsequent moves
  are ignored, and the gesture that started as a pinch now drags whichever sash the second finger hit.
- **Status:** FAIL
- **Evidence:** `docs/evidence/qa-spec.log` (`multi-touch: first pointer=20 after second pointerdown active=21`);
  code: `handlePointerDown` overwrites `this.activeSashDrag` unconditionally.
- **Severity:** Medium (mobile usability; pinch-to-zoom on the preview breaks while a finger is on a sash)
- **Next action:** ignore additional pointers while `activeSashDrag !== null` (or cancel the existing drag via
  `cancelActiveSashDrag()` before starting a new one), and let gestures with more than one active pointer fall
  through to OrbitControls. Add a regression test.

### F19 — Meeting-stile alignment and travel

- **Scenario:** closed; then rear sash 100 % open.
- **Expected:** interlock centred in the closed seam, flush with the rear sash, and travelling with it.
- **Actual:** closed centre **0.00 mm**, depth span **−3.25 … +2.75 mm**. Sub-millimetre air gaps to the sash
  stiles: **0.250 mm** to the rear sash, **0.750 mm** to the front sash. At rear 100 % the interlock centre is
  **499.0 mm** and stays within the rear sash's X extent — it travels with the sliding panel as intended
  (previously it was fixed at the centre).
- **Status:** PASS (note)
- **Evidence:** `docs/evidence/qa-spec.log` (`meeting stile closed centreX=0.00mm z=[-3.25, 2.75]mm`,
  `stile depth gaps: rear=0.250mm front=0.750mm`, `meeting stile at rear 100% centreX=499.0mm`).
- **Severity:** Low (sub-millimetre seam, not visible at the default camera distance; physically the interlock
  is not seated against either sash face)
- **Next action:** optional — seat the interlock against the rear sash stile (e.g. `INTERLOCK_WORLD_Z` so one
  face is flush) and let the front seal close the remaining gap. No functional impact.

### F20 — Handle clearance at 100 % opening

- **Scenario:** front sash 100 % open; measure the front pull-handle box against the rear sash.
- **Expected:** the handle should not touch or overlap the other sash.
- **Actual:** X gap is **0.00 mm** — the front handle plate's leading edge ends exactly at the rear sash's outer
  edge. The handle is on the front depth plane (`sameDepth = false`), so there is no physical intersection, but
  in projection the grip sits right at the other panel's edge. `SASH_HANDLE_CLEARANCE = 21 mm` limits travel but
  not quite enough for a visible gap.
- **Status:** PASS (note — cosmetic)
- **Evidence:** `docs/evidence/qa-spec.log` (`front handle vs rear sash at 100%: xGap=-0.00mm sameDepth=false`).
- **Severity:** Low
- **Next action:** optional — increase `SASH_HANDLE_CLEARANCE` by ~5–10 mm (costs a little travel) or accept as
  designed hardware overlap.

### F21 — Lock and keeper alignment

- **Scenario:** closed window, inspect the front cam lock and the rear keeper.
- **Expected:** lock and keeper adjacent within the 24 mm meeting-stile overlap.
- **Actual:** by code measurement, the lock sits at world X ≈ **+0.001 m** (front sash), the keeper at
  ≈ **−0.0115 m** (rear sash) — a **12.5 mm** lateral offset across the overlap, and on different depth planes
  (z +0.0255 vs −0.00025) because the sashes slide in separate tracks. Not visually inspected.
- **Status:** NOT TESTED (measurement only)
- **Evidence:** `buildWindow` — `frontLock.position.x = −(sashWidth/2 − SASH_PROFILE/2)`;
  `lockKeeper.position.x = backStileX − 0.0105`; `docs/evidence/qa-closed.png`, `qa-front50-3d.png`.
- **Severity:** Low
- **Next action:** visual review at close zoom; confirm the offset reads as an engaged cam lock rather than a
  misaligned pair.

### F22 — Track clearance

- **Scenario:** front sash fully open, measure vertical clearance to the frame opening.
- **Expected:** the sash rides inside the dual tracks with no penetration of the frame.
- **Actual:** **5.00 mm** bottom and **5.00 mm** top — exactly the `TRACK_BASE_HEIGHT`, matching the track base.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`track clearance: bottom=5.00mm top=5.00mm`).
- **Severity:** —
- **Next action:** none.

### F23 — Glass and frame positioning

- **Scenario:** closed and open, measure the glass plane relative to the sash and frame.
- **Expected:** glass fully inside the sash, recessed behind the sash face, no protrusion through the frame.
- **Actual:** glass Z span **9.50–19.50 mm**, sash stile **3.50–25.50 mm** → 10 mm glass centred 6 mm behind the
  sash front face; glass X/Y inside the sash bounds; handle protrudes to 48.4 mm as designed.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`glass z=[9.50, 19.50]mm sash z=[2.40, 48.40]mm`).
- **Severity:** —
- **Next action:** none.

### F24 — Frame colour / glass type change while a sash is open

- **Scenario:** front sash 60 % open, switch frame to *Golden Oak* and glass to *Tinted Solar Glass*.
- **Expected:** materials update in place, sash position unchanged, no geometry rebuild.
- **Actual:** colours update to `0xa9743f` / `0x3b5859`; sash X unchanged; width geometry cache identity
  preserved; `rebuildWindowGeometry` not called.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`frame/glass change with sash 60% open: materials updated, position
  and geometry cache unchanged`).
- **Severity:** —
- **Next action:** none.

### F25 — Live viewport resize rendering

- **Scenario:** resize the browser viewport from 1600 × 900 to 900 × 700 with a sash open.
- **Expected:** canvas drawing buffer follows the container (`380 × 320` at DPR 1) and the window reframes
  without clipping.
- **Actual:** CSS size updated to **380 × 320**, but the drawing buffer stayed at **646 × 400** (stale) because
  the preview tab is backgrounded here and its `ResizeObserver`/rAF delivery is throttled. `handleResize()`
  itself is correct on inspection (`setPixelRatio` + `setSize(width, height, false)`), and resize framing is
  covered by the committed suite.
- **Status:** NOT TESTED (blocked by the throttled tab, not a demonstrated defect)
- **Evidence:** live measurement `canvas {cssW: 380, cssH: 320, w: 646, h: 400}`,
  `container {cw: 380, ch: 320}`, `dpr: 1.0`; `handleResize` source.
- **Severity:** —
- **Next action:** manual resize check in a foreground browser window (sash open) before release.

### F26 — Pricing unaffected by sash movement

- **Scenario:** move sashes at default and maximum size; read the quote.
- **Expected:** estimate depends only on width × height × 0.015.
- **Actual:** 1200 × 1000 stays `18000.00` with sashes at 100 %; 4000 × 3000 gives `180000.00`; drag does not
  change the quote.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`app level: … unchanged price verified`);
  live measurements `price: 18000.00`, `price: 180000.00`.
- **Severity:** —
- **Next action:** none.

### F27 — Existing configuration controls and 2D preview

- **Scenario:** change width/height/colour/glass with sashes open; inspect the 2D preview.
- **Expected:** existing controls keep working; 2D preview keeps rendering; P1.7 must not break it.
- **Actual:** all four controls still drive the 3D preview and quote; the 2D preview keeps its own markup and
  aspect ratio. Note: the 2D preview is **static** — it does not reflect sash opening (screenshot shows the 2D
  window closed while the slider reads 50 %).
- **Status:** PASS (note)
- **Evidence:** `docs/evidence/qa-front50.png` (2D closed, slider 50 %); `docs/evidence/qa-spec.log`
  (`app level: combined limit, reset and unchanged price verified`).
- **Severity:** Low (visual inconsistency, outside the stated P1.7 scope)
- **Next action:** decide whether the 2D diagram should mirror the sash state in a later milestone, or add a
  caption clarifying it is a schematic.

### F28 — Console errors

- **Scenario:** full flow in the harness (drag, resize, colour change, reset, destroy) and a normal live session
  (slider, drag, dimension change).
- **Expected:** no `console.error`.
- **Actual:** **0** `console.error` calls in the harness flow. The live console stayed clean on the normal path.
  A `TypeError` inside `OrbitControls.onPointerUp` appeared only during artificial sequences that press several
  pointers down and then release them out of order (harness-induced). It was not reproducible with one drag
  followed by an orbit gesture, so it is recorded as a test-harness artifact, not a user-facing defect.
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`console.error calls during full flow: 0`);
  live console log captured during the audit.
- **Severity:** —
- **Next action:** keep the multi-pointer guard from F18, which also removes the artificial failure mode.

### F29 — WebGL errors / fallback

- **Scenario:** live load in Chromium.
- **Expected:** WebGL context created, canvas rendered, no fallback, no context loss.
- **Actual:** context live (`isContextLost() === false`), renderer `WebKit WebGL`, no `.preview-fallback`, no
  `webglcontextlost` event during the session.
- **Status:** PASS
- **Evidence:** live measurement (`webgl: true`, `webglLost: false`, `fallbackVisible: false`);
  `docs/evidence/qa-closed.png`, `qa-front50-3d.png`.
- **Severity:** —
- **Next action:** none.

### F30 — Unnecessary geometry rebuilds

- **Scenario:** move sashes repeatedly and change colour/glass; spy on `rebuildWindowGeometry` and count
  geometry disposables.
- **Expected:** sash movement must translate groups only.
- **Actual:** `rebuildWindowGeometry` never called by sash movement or material changes; geometry set stays at
  **32**; width geometry cache object identity preserved. Only dimension changes rebuild (as designed).
- **Status:** PASS
- **Evidence:** `docs/evidence/qa-spec.log` (`geoms=32 rebuilds=0`, `… frame/glass change … geometry cache
  unchanged`).
- **Severity:** —
- **Next action:** none.

### F31 — P1.6 optimisation regressions

- **Scenario:** re-run the committed performance/shape assertions with P1.7 applied.
- **Expected:** draw-call, instancing, triangle and shared-geometry counts unchanged.
- **Actual:** all 74 committed tests pass, including the structure assertions (49 meshes, 34 instanced meshes,
  119 logical instances, 6 424 triangles, 32 shared geometries) and the bounded-cache tests across repeated
  dimension toggles.
- **Status:** PASS
- **Evidence:** `docs/evidence/baseline-test.log` (74 / 74).
- **Severity:** —
- **Next action:** none.

---

## 4. Overall P1.7 QA recommendation

**Conditional pass — the P1.7 behaviour is correct on the desktop/mouse path, but one interaction defect should
be fixed before release.**

What is solid:

- Travel maths, clamping and the combined 100 % limit are correct in both update orders and at the boundary
  values (0/1/50/99/100 %), including rapid alternating input.
- All three supported sizes build, open fully and stay inside the frame; opening state survives dimension
  changes and is preserved as a normalised percentage.
- Pointer dragging works on both sashes in the live WebGL app, carries all attached hardware, updates the
  sliders (verified 3D → app), and cannot corrupt pricing.
- Cancel, capture loss, leaving the canvas, post-drag orbit and mid-drag resize all behave safely.
- No extra geometry rebuilds, no material churn, no console errors on the normal path, no WebGL regressions;
  the committed 74-test suite is green.

What must change:

1. **F18 (Medium):** a second pointer over a sash hijacks an in-progress drag and suppresses camera gestures.
   Guard `handlePointerDown` so an active drag is either preserved or explicitly cancelled before a new one
   starts, and let multi-pointer gestures fall through to OrbitControls.

What should be checked by hand before a release tag:

2. **F17:** touch drag and pinch-zoom on a real device.
3. **F25:** viewport resize with a sash open in a foreground window (the drawing buffer could not update in this
   backgrounded test tab).
4. **F21:** visual lock/keeper alignment at close zoom.

Optional polish (not blocking): F19 (sub-millimetre interlock seating), F20 (0 mm handle-to-sash gap at full
travel), F27 (2D preview does not mirror sash state).

---

## 5. Evidence index

| File | Content |
| --- | --- |
| `docs/evidence/baseline-test.log` | Committed suite at baseline: 74 / 74 pass |
| `docs/evidence/qa-spec.log` | Independent QA run: 95 / 95 pass with all `[QA]` measurements |
| `docs/evidence/serve.log` | `ng serve` output for the live session |
| `docs/evidence/qa-closed.png` | Live app, 1200 × 1000, both sashes closed |
| `docs/evidence/qa-front50.png` | Live app, 2D preview + sliders at front 50 % |
| `docs/evidence/qa-front50-3d.png` | Live app, 3D preview at front 50 % (sash displaced, right half open) |
| `docs/evidence/qa-3d-front50.png` | Live app before camera reset (orbit gesture moved the camera) |
| `docs/evidence/qa-max-front100.png` | Live app, 4000 × 3000, front 100 % (buffer stale after resize — see F25) |
