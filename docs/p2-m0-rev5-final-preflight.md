# WindowCraft P2 M0 — Revision 5 Final Independent Preflight

**Reviewer:** Freebuff (independent QA)
**Date:** 6 December 2026
**Subject:** `p2-m0-implementation-spec-rev5.md` (Revision 5, 79245 bytes, 15 sections)
**Worktree:** `C:\Users\sovan\Downloads\Code\windowcraft-ai2`
**Branch:** `feature/p17-qa-review` · **HEAD:** `475951beb55ea1842b17a15744cc69577d7bbc7d`
**Scope:** targeted preflight of the pricing fingerprint, the six disputed assertions, the test matrix, and execution feasibility. Not a repeat of the 24-finding architecture review.

**Verdict: CONDITIONALLY READY** — see §8. The fingerprint blocker (B-1) is **closed by independent reproduction**, and the standalone-command blocker (B-5) is **closed**. Three new blocking corrections were found, all in test mechanics rather than architecture: the fingerprint needs an explicit per-test timeout, the 10 s runtime target is unattainable and the §6.7 fallback must become the default placement, and the `S-07` gate fails against `475951b`.

All figures below are from commands executed in this worktree on 6 December 2026. Nothing is inferred from Revision 5's own claims.

---

## 1. Verified baseline and environment

### 1.1 Git and runtime state

| Check | Command | Result |
|---|---|---|
| Branch | `git branch --show-current` | `feature/p17-qa-review` |
| HEAD | `git rev-parse HEAD` | `475951beb55ea1842b17a15744cc69577d7bbc7d` |
| Subject | `git log -1 --format='%h %s'` | `475951b Complete P1.7.1 sash interaction and accessibility fixes` |
| Tracked diff | `git diff --stat` | empty |
| Untracked | `git status --porcelain -uall` | `docs/` only (7 reports + 20 evidence files) — all pre-existing and unmodified |
| Stash | `git stash list` | `stash@{0}: On feature/p17-qa-review: Freebuff P1.7.1 verified revision B backup` — present, untouched |
| Node | `node -v` | `v22.23.5` |
| npm | `npm -v` | `10.9.9` |

`node_modules` is absent from this worktree. Test runs used a temporary directory junction to the sibling `windowcraft-3d-configurator` installation (same Angular 22.3.0 / Vitest 5 / jsdom 31 dependency set). The junction was removed after the runs. No dependency, lockfile or configuration file was created, modified or committed.

### 1.2 Baseline suite, three consecutive runs

`npx --no-install ng test --watch=false`

| Run | Exit | Wall clock | Vitest `Duration` | Result |
|---|---|---|---|---|
| 1 (cold) | 0 | 14 307 ms | 3.68 s | `Tests 75 passed (75)` |
| 2 | 0 | 9 797 ms | 2.15 s | `Tests 75 passed (75)` |
| 3 | 0 | 9 501 ms | 2.12 s | `Tests 75 passed (75)` |

- **Median wall clock: 9.80 s.** Declarations: `src/app/app.spec.ts` 11 tests, `…component.spec.ts` 64 tests — matching Revision 5 §2.2 and the 75-case baseline.
- The 75-case count is therefore confirmed by execution, not only by static reading. This is the anchor for the 151 figure.
- **Wall clock is dominated by the Angular build/startup stage, not by the tests.** Warm runs spend ~7.5 s before Vitest starts and ~2.1 s inside it. This matters for §5.3.

---

## 2. Pricing fingerprint verification

### 2.1 Independent implementation

I wrote a fresh implementation from the §6.3–6.4 prose only, in `%TEMP%\wc-fp\fp.ts`, outside the repository, with no dependency on the project. The specification was treated as a description to be executed, not as source to be copied.

Reproduced elements, all unambiguous in the text:
- Domain: `w` 300…4000 outer, `h` 300…3000 inner, every pair once (9,996,401).
- Production value: `(w * h * 0.015).toFixed(2)`, cents obtained by deleting the decimal point.
- Reference: `refCents = Math.floor((3 * w * h + 1) / 2)` — integer-only half-up.
- Record: `w + "," + h + "," + refCents + "," + prodCents + "\n"`, ASCII.
- FNV-1a 32: offset basis `0x811c9dc5` set **once**, per character `h ^= c; h = Math.imul(h, 0x01000193) >>> 0`, output 8 lowercase hex digits, single stream across all records.

Before trusting the digest I validated the hash function against published FNV-1a vectors: `""` → `811c9dc5`, `"a"` → `e40c292c`, `"foobar"` → `bf9cf968` (3/3 pass). Without that self-check a digest mismatch could not be attributed to the grid rather than to the hash.

### 2.2 Three executions

| Run | Total | Mismatches | Down | Up | Percent | Fingerprint | Elapsed |
|---|---|---|---|---|---|---|---|
| 1 | 9,996,401 | 1,690,798 | 1,690,798 | 0 | 16.914% | `c257d4f8` | 4 877.0 ms |
| 2 | 9,996,401 | 1,690,798 | 1,690,798 | 0 | 16.914% | `c257d4f8` | 4 776.7 ms |
| 3 | 9,996,401 | 1,690,798 | 1,690,798 | 0 | 16.914% | `c257d4f8` | 5 108.2 ms |

**Every expected value in the assignment is reproduced exactly, three times, without hard-coding the fingerprint.** The value was computed, not compared against the expected constant, on the first run; only the assertions printed afterwards use it.

Corroborating rows also reproduced:
- Spec §6.5 sample mismatches: `301x301 prod=1359.01 ref=135902`, `301x303 1368.04/136805`, `301x309 1395.13/139514`, `301x311 1404.16/140417` — identical, including order.
- Spot prices 9/9: `1200×1000 → 18000.00`, `300×300 → 1350.00`, `4000×3000 → 180000.00`, `4000×1000 → 60000.00`, `1201×999 → 17996.99`, `301×301 → 1359.01`, `333×333 → 1663.34`, `999×1001 → 14999.98`.
- FP-02 oracle rows 2/2: `(1200,1000) → 1800000`, `(301,301) → 135902`.

**Blocker B-1 is closed.** The retired candidate `606b9839` finds no support; `c257d4f8` is the value a literal reading of §6.3–6.4 produces.

### 2.3 Standalone TypeScript execution

§6.11's dynamic-import form was tested verbatim from the repository root:

```
node --input-type=module -e 'const m = await import("./testing/pricing-grid.helper.ts"); console.log(JSON.stringify(m.computePricingGrid()));'
```

Result: **exit 0**, stdout `{"total":9996401,"mismatches":1690798,"down":1690798,"up":0,"fingerprint":"c257d4f8"}`.

Two caveats, neither blocking:
1. Node writes a `MODULE_TYPELESS_PACKAGE_JSON` **warning to stderr**, because `package.json` has no `"type"` field and §11 forbids adding one. The gate must therefore assert *exit 0 and the parsed stdout object*, not "no output" and not "empty stderr".
2. A static load (`node testing/pricing-grid.helper.ts`) also exits 0, and `node fp.ts` with no flags at all ran fine. Node 22.23.5's type stripping is confirmed for both forms. `§14.2 U-9` is therefore resolved, not merely re-deferred.

**Blocker B-5 is closed**, with the stderr caveat in correction C-6.

### 2.4 The in-suite form does not run as specified

This is the most consequential finding of the preflight.

I built the helper in §6.10's required form (`testing/pricing-grid.helper.ts`, no imports, erasable TypeScript only, exporting `computePricingGrid()`) and a probe spec at `src/app/characterisation/p2-preflight-probe.spec.ts` importing it as `'../../../testing/pricing-grid.helper'`. Both files were temporary and have been deleted.

First run, with FP-01 written exactly as §4.3.7/§6.8 prescribe (a plain `it(...)`):

```
❯ src/app/characterisation/p2-preflight-probe.spec.ts (1 test | 1 failed) 5778ms
TestTimeoutError: Test timed out in 5000ms.
    Tests  1 failed | 75 passed (76)
```

The grid is **slower inside Vitest than standalone**: 5.8 s on the failing run, then 11 560 ms and 13 308 ms on later runs (Vitest `Duration` for the single file: 11.6 s and 13.3 s). The standalone figure is 4.78–5.11 s; the in-suite figure is 2–2.6× that, because each of the 9,996,401 iterations also runs inside jsdom with the transform and worker overhead of the runner.

Vitest's default `testTimeout` is 5 000 ms. The Angular builder does not raise it, and §11 forbids configuration changes, so the only permitted fix is test-local. With `it('…', { timeout: 60000 }, () => …)` the same probe **passed**:

```
✓ src/app/characterisation/p2-preflight-probe.spec.ts (1 test) 13308ms
Test Files  3 passed (3)
     Tests  76 passed (76)
Duration  15.05s
```

So the specified FP-01 is not merely slow — **as written it fails, and it fails intermittently depending on host speed**. On a faster machine it would pass; on this host it fails. That is the worst kind of gate: non-deterministic. Correction C-1.

---

## 3. Disputed assertions, resolved against `475951b`

| # | Dispute | Verdict | Evidence |
|---|---|---|---|
| **HI-4** | Review claimed `component.spec.ts:2007` has no travel table; Rev 5 says it asserts `maxSashTravelM`. | **Rev 5 is right. `S-02` is EXISTING.** | `2007`–`2010` hold `{300, 0.049}`, `{1200, 0.499}`, `{4000, 1.899}` as `expectedLmaxM`; `2019` asserts `expect(state.maxSashTravelM).toBeCloseTo(expectedLmaxM, 5)`. A per-width travel value is asserted in the same test that asserts clearance. |
| **PTR-12** | Does C33 already cover the release count on `pointercancel`? | **No. PTR-12 is genuinely NEW.** | The spy is created at `2175` (`releasePointerCapture: vi.fn()`), `pointercancel` is dispatched at `2270`, and the only assertion after it is `expect(state.controls!.enabled).toBe(true)`. No `toHaveBeenCalledTimes` on the release spy anywhere in `2166`–`2273`. The spy's existence is not coverage. |
| **S-07** | Does App coverage already test rear-first ordering? | **The gate FAILS. S-07 is a duplicate.** | In `app.spec.ts:249`: front max is asserted `'100'` at `283` *before* the rear write; the rear slider is then set to `60` and clamps to `35` (`302`–`303`); the very next assertion is `expect(frontSlider.max).toBe('65')` at `305`. The complementary maximum is therefore already asserted **as a consequence of a rear write**, which is precisely S-07's stated content. `§14.1 B-6` is closed negatively — the test must be withdrawn, not implemented. |
| **DIM-02** | front max 75, rear max 55, price `36000.00`. | **All three confirmed by derivation from `app.ts`.** | `maxFrontSashPercent = 100 − backSashPercent = 100 − 25 = 75`; `maxBackSashPercent = 100 − frontSashPercent = 100 − 45 = 55`; `2400 × 1000 × 0.015 = 36000` → `"36000.00"`. The clamp chain also holds: front 45 against rear 0 is accepted, rear 25 against front 0.45 is accepted (limit 55). `§14.2 U-1` is resolved: the values are derived, correct and safe to hard-code. |
| **SASH-02** | `NaN` and `Infinity` normalise to 0; reset at 0/0 schedules nothing. | **Confirmed.** | `clampUnit` (`1966`–`1972`) returns **0** for any non-finite value, unlike `clampMm` which returns `fallback`. `syncSashOpenState` (`1997`–`2022`) then sees two unchanged candidates and takes `changed = false`, so nothing is applied. `resetSashPositions` (`1957`–`1965`) returns early when both applied and both model values are 0 — the no-render expectation is correct by construction. `§14.2 U-2` is resolved. |
| **S-06 / S-07** | Simultaneous vs sequential sash behaviour. | **Both descriptions correct; one label is wrong.** | Simultaneous `(1, 1)` with both changed takes the `else` branch at `2013`–`2016`: `nextFront = 1`, `nextBack = min(1, max(0, 1 − 1)) = 0`, then the `untracked` write-back stores both — matching S-06's expectation that `backSashOpen()` becomes `0`. Sequential App input is clamped per-setter against the other value (`app.ts` `clampSashOpen`), matching S-07. **Wording defect:** `§4.3.5` calls this the "front-priority branch"; the code has no such branch — front priority is the *both-changed* `else` path. Cosmetic, but it would send an implementer looking for code that does not exist. |

No disputed assertion in Revision 5 was found to be wrong on behaviour. One (HI-4) is wrong in the *review*, two reviews' claims (PTR-12, D-4) are confirmed, and one Rev 5 test (S-07) is invalidated by its own gate.

---

## 4. Test matrix reconciliation

### 4.1 The arithmetic is internally consistent

Recomputed from the §4.3.8 and §7.1 tables, row by row:

- **IDs:** 30 (OPT-02 is one ID carried by two declarations).
- **Declarations:** 31 (30 single-declaration IDs + OPT-02's second declaration).
- **Cases:** 76. Verified by summation: the ten `app.*` IDs contribute 37 (1+1+1+1+1+1+1+5+20+5), the pointer/sash IDs 18, OPT-02 9, lifecycle 9, FP-01/FP-02 3.
- **Totals:** 31 + 3 existing declarations … more directly, 75 existing + 76 new = **151**, which matches §1, §4.3.8, §7.1 and §9.1 gate 6.

The §7.1 per-file subtotals also reconcile: 4/8 + 2/25 + 4/4 + 4/4 + 3/4 + 2/2 + 1/8 + 2/9 + 7/9 + 2/3 = 31/76. Every ID appears in exactly one file. **No arithmetic error was found in the matrix**, which is unusual and worth stating plainly.

### 4.2 What is wrong is the composition, not the count

| Item | Finding | Effect on counts |
|---|---|---|
| **S-07** | Its own gate (§4.3.5: "confirm App spec 249 does not already read front maxima after a rear-only write") is triggered. App spec `305` does exactly that, and `283` establishes the pre-write value, so the assertion is a real transition and not a coincidence. | −1 ID, −1 declaration, −1 case |
| **OPT-02, unchanged-preset rows** | Two of the nine rows (Anthracite for the frame declaration, Double Glazing for the glass declaration) select the *already applied* preset. Angular signal inputs use `Object.is` equality, so **setting the same string never re-runs the effect at all** — the row never reaches `applyFrameColor`, and would pass with the guard deleted. It is a vacuous case, not a coverage gain. The guard is only reachable when a *different* string resolves to the same preset (`FRAME_PRESETS.get(x) ?? default`, `959`–`963`), and that is already EXISTING at component spec `1298`–`1308` ("Repeating an unknown fallback preset that resolves to the already-applied preset triggers no render", asserting both `raf.callsFor(handleAnimationFrame)` length 0 and `renderSpy` not called). | −2 cases if the two rows are dropped; totals become 73 and 148 |

Corrected totals, if both corrections are applied: **29 IDs, 30 declarations, 73 new cases, 148 total** (149 with INT-01).

I recommend C-3 and C-4 together rather than re-labelling: keeping a case that cannot fail is worse than an honest gap, and the behaviour it pretends to cover already has a stronger existing assertion.

### 4.3 SES-03 needs a sharper definition to be meaningful

`handleResize(forceRender)` (`1905`–`1945`) re-applies the pixel ratio only when `pixelRatio !== lastDevicePixelRatio` **or** `forceRender` is true, and short-circuits entirely before that when size and ratio are unchanged and `forceRender` is false. Call sites: `handleResize(true)` at `728` and `848` (init), `handleResize(false)` from the `ResizeObserver` at `846`.

Consequences for the three rows:
- **Row 1** (DPR 3 on init → `setPixelRatio(2)`) is meaningful, but only if `window.devicePixelRatio` is redefined *before* the fixture is created. Otherwise init runs at the jsdom default of 1 and the row asserts the wrong number.
- **Row 2** ("changing only DPR and resizing re-applies") is **only meaningful across the clamp**. `Math.min(dpr, 2)` means 3 → 2 and 2 → 2 both yield 2: the second changes nothing. The row must transition **1 → 3** (ratio 1 → 2) to produce an observable call, and must be driven through the `ResizeObserver` callback (`forceRender=false`), not by calling a resize path that forces a render — `forceRender` re-applies `setPixelRatio` unconditionally and would make the row pass regardless of the DPR logic.
- **Row 3** ("unchanged DPR and size calls nothing") likewise requires the non-forced path; through the forced path `setPixelRatio` is always called.

Feasible as written only with those three refinements (correction C-5). The underlying claim in §4.3.6 that no existing test varies DPR is confirmed: the only occurrence of `setPixelRatio` in the component spec is the mock at line 80.

---

## 5. Execution feasibility

### 5.1 Runner options are real and behave as needed

`@angular/build:unit-test` `schema.json` declares `include` (default `["**/*.spec.ts","**/*.test.ts"]`, relative to the project source root) and `exclude` (same base). Verified by execution:

| Command | Exit | Tests | Vitest `Duration` | Wall |
|---|---|---|---|---|
| `ng test --watch=false` (baseline) | 0 | 75 | 2.12–3.68 s | 9.5–14.3 s |
| `… --include app/characterisation/p2-preflight-probe.spec.ts` | 0 | **1** | 12.91 s | 16 180 ms |
| `… --include src/app/characterisation/p2-preflight-probe.spec.ts` | 0 | **1** | 13.99 s | 17 490 ms |
| `… --exclude app/characterisation/p2-preflight-probe.spec.ts` | 0 | **75** | 2.17 s | 10 263 ms |
| `ng test --watch=false` (probe present, timeout raised) | 0 | **76** | 15.05 s | 22 335 ms |

Both `include` forms work. The `src/`-prefixed literal path in §6.7 is accepted even though the documented base is the source root, so **§6.7's fallback command is usable verbatim** — no path correction is required. `exclude` restores the exact 75-case baseline, so the fingerprint can be kept out of the default suite by command alone, with no `angular.json` or script change.

### 5.2 Discovery and cross-root imports work

The probe under `src/app/characterisation/` was discovered by default (76 tests ran), and its import of `../../../testing/pricing-grid.helper` — a file **outside** `src/` — compiled and executed under both `ng test` and `tsc` through the builder. So the §7.3 layout is not merely plausible: the cross-root import resolves in the real runner. The remaining §7.3 gates (no `testing/` path in `tsc --listFiles`; no marker string in `dist/`) still need the implementer to run them, but the failure mode Rev 4 feared (helpers type-checked into the app program) does not affect test execution.

### 5.3 The 10 s runtime target cannot be met

- Baseline median wall clock **9.80 s** — 0.2 s under the target, before any new test exists.
- With FP-01 in the suite: **15.05 s** Vitest duration, **22.3 s** wall.
- The single fingerprint command alone: **12.9 s** duration, **16.2 s** wall.

The §6.7 criterion is median wall clock below 10.0 s. It fails by a wide margin, and it fails for a reason the specification already half-anticipated (§10.3: the Angular build stage alone is ~5.7 s). Adding a ~5–13 s arithmetic pass to a 9.8 s pipeline cannot satisfy a 10 s budget.

**Therefore the §6.7 fallback should stop being conditional and become the placement.** FP-01 and FP-02 should live outside the default suite from the start, run by the verified `--include` command, with their result recorded in the baseline. The pass criterion should be the four fingerprint values (§6.8), with a generous ceiling (60 s) that catches a hang rather than a slow host. This also removes the non-determinism of C-1's timeout from the everyday suite.

### 5.4 Dependency and configuration neutrality

Confirmed: the probe ran with no manifest, lockfile, `angular.json` or `tsconfig` change. `git diff --stat` is empty and `git status --porcelain -uall` shows only pre-existing `docs/`. The standalone command needs no package and no flag. The `node_modules` junction was a local workaround for the absent install in this review worktree and is not an M0 artefact.

---

## 6. Remaining blockers

| ID | Blocker | Status after this preflight | Owner |
|---|---|---|---|
| B-1 | Reproduce `c257d4f8` / 1,690,798 | **CLOSED** — reproduced 3×, plus in-suite | — |
| B-2 | User approval of Q1–Q6 | **OPEN** — nothing in this preflight can close it | User |
| B-3 | §7.3 helper gates (tsc `--listFiles`, `dist` markers) | **PARTIAL** — cross-root import and discovery proven; the two static-output gates still need running | Implementer |
| B-4 | §6.7 runtime gate and `--include` fallback | **CLOSED NEGATIVE** — `--include` works, the target fails, fallback becomes mandatory (C-2) | Implementer |
| B-5 | §6.11 standalone command | **CLOSED** — exit 0 with the expected JSON; stderr warning noted (C-6) | — |
| B-6 | S-07 gate | **CLOSED NEGATIVE** — remove S-07 (C-3) | Implementer |
| B-7 | INT-01 feasibility | **OPEN** — not examined here; remains conditional and correctly excluded from the 76 | Implementer |
| **B-8 (new)** | FP-01 exceeds Vitest's 5 s default timeout | **OPEN** — requires a test-local timeout (C-1) | Spec author |

---

## 7. Required specification corrections

**C-1 (blocking) — FP-01/FP-02 need an explicit per-test timeout.**
Vitest's default is 5 000 ms; the grid takes 5.8–13.3 s in this runner. Without a timeout the specified test fails, and fails or passes depending on host speed. §4.3.7 must specify the third-argument form, e.g. `it('…', { timeout: 60000 }, () => …)`, for both declarations. No configuration change is needed, so §11 is unaffected. §6.8 should state that a timeout is a failure, whereas slow-but-correct is not.

**C-2 (blocking) — make the §6.7 fallback the default placement.**
Measured: baseline median 9.80 s wall; with FP-01, 22.3 s. §6.7's "target below 10.0 s, otherwise fallback" must become "FP-01/FP-02 are a separate mandatory command", with the `--include` command as the canonical one (verified working in both path forms). Replace the ambiguous runtime criterion with: the fingerprint command exits 0 within 60 s and reports the four §6.8 values.

**C-3 (blocking) — withdraw S-07.**
Its gate is triggered by `app.spec.ts:283`/`305`. Remove S-07 from §4.3.1, §4.3.8, §4.5, §7.1 and §9.3's file description, and add it to §5.3's mapping table against App spec 249. Totals become 29 IDs / 30 declarations / 73 cases / 148 total.

**C-4 (blocking) — fix OPT-02's unchanged-preset rows.**
Two of nine rows cannot fail, because an unchanged signal-input value never re-runs the effect and an unknown preset resolving to the applied preset is already asserted at component spec `1298`–`1308`. Either drop the two default-preset rows (recommended: 7 cases, totals 73/148 as above) or state per-row expectations (0 renders and 0 scheduled frames for the unchanged row) and cite `1298`–`1308` as the existing guard coverage. Do not leave "exactly one render per change" asserted for a no-op row.

**C-5 (minor) — tighten SES-03.**
Row 1 must redefine `devicePixelRatio` before fixture creation. Row 2 must transition **1 → 3** (crossing the `min(dpr, 2)` clamp; 3 → 2 is not observable) and must be driven through the `ResizeObserver` callback (`forceRender === false`). Row 3 must also use the non-forced path, since `handleResize(true)` always re-applies `setPixelRatio`. Cite `1905`–`1945`, `846`, `728`.

**C-6 (minor) — state the §6.11 gate on stdout and exit code.**
Node emits `MODULE_TYPELESS_PACKAGE_JSON` on stderr for `testing/pricing-grid.helper.ts`. The gate must pass on exit 0 plus the parsed JSON, not on an empty stderr. Adding `"type": "module"` is prohibited by §11 and unnecessary.

**C-7 (minor) — correct the branch name in §4.3.5.**
The front-priority path in `syncSashOpenState` is the both-changed `else` branch (`2013`–`2022`), not a named "front-priority branch". Also record in §2.4/§14.3 that D-1 (HI-4), D-4 (PTR-12) and C-1/C-3 are now independently confirmed by this preflight, so implementation does not re-litigate them.

Optional, non-blocking: `§7.1` could note that `--include` accepts both `app/…` and `src/app/…`, since the documented base is the source root and the literal `src/` form works anyway.

---

## 8. Final verdict

**CONDITIONALLY READY.**

Revision 5's substance is sound and the fingerprint is real. The blocker that held the previous verdict — B-1, "Freebuff must reproduce `c257d4f8`" — is closed, and it closed cleanly: the algorithm in §6.3–6.4 is complete enough that an independent implementation, written from prose alone and validated against FNV-1a reference vectors, reproduces the count, both directions, the percentage and the digest exactly, three times, and again inside the Angular runner. `B-5` is also closed: the §6.11 command works as written. The test matrix's arithmetic is fully consistent at 30/31/76/151, and none of the six disputed assertions was found wrong on behaviour.

It is not READY because three defects would cause the implementer to fail on day one:

1. FP-01 **fails as specified** on this host (5 s default timeout vs 5.8–13.3 s measured). (C-1)
2. The 10 s runtime target is unattainable — the baseline alone consumes 9.80 s of it — so the fingerprint must move out of the default suite by design, not as an exception. (C-2)
3. S-07 **must be withdrawn**; its gate is triggered by assertions that already exist at `app.spec.ts:305`. (C-3)

Plus one coverage-logic correction (OPT-02's vacuous rows, C-4) and three minor precision fixes (C-5–C-7). All are edits to the specification's test definitions, none touches the architecture, the scope, the file allocation or the 24-finding resolution register.

**Implementation may begin when C-1 through C-4 are incorporated and the user approves Q1–Q6 (B-2).** C-5 through C-7 should be applied at the same time, since they cost nothing. The remaining §7.3 static-output gates (B-3) stay with the implementer and are unaffected by the negative result on the runtime gate: the cross-root helper import already runs in the real runner, so those gates verify only that helpers stay out of the app bundle.

---

## Appendix A — Commands executed

All from `C:\Users\sovan\Downloads\Code\windowcraft-ai2`, Git Bash, Node v22.23.5 / npm 10.9.9.

```
git branch --show-current; git rev-parse HEAD; git status --porcelain -uall; git stash list; git diff --stat
node -v; npm -v
# temporary junction to the sibling install (removed afterwards)
N=1..3: npx --no-install ng test --watch=false        # baseline, wall clock + Duration + counts
node "$TEMP/wc-fp/fp.ts"                              # ×3, independent fingerprint
node --input-type=module -e 'const m = await import("./testing/pricing-grid.helper.ts"); …'   # §6.11
node testing/pricing-grid.helper.ts                   # static form, exit 0
npx --no-install ng test --watch=false                # with probe, no timeout → TestTimeoutError
npx --no-install ng test --watch=false                # with probe, timeout 60000 → 76 passed
npx --no-install ng test --watch=false --include app/characterisation/p2-preflight-probe.spec.ts
npx --no-install ng test --watch=false --include src/app/characterisation/p2-preflight-probe.spec.ts
npx --no-install ng test --watch=false --exclude app/characterisation/p2-preflight-probe.spec.ts
rm -rf src/app/characterisation testing; <delete node_modules junction>
```

Temporary artefacts — `%TEMP%\wc-fp\fp.ts`, the probe spec, `testing/pricing-grid.helper.ts`, the junction and all run logs — were created outside version control or removed. `git status --porcelain -uall` after cleanup shows only the pre-existing `docs/` files; `git diff` is empty; `stash@{0}` is unchanged; HEAD is still `475951b`.

## Appendix B — Limitations of this preflight

- **Host-specific timings.** All wall-clock and grid-runtime figures are from one Windows machine. The fingerprint *values* are host-independent; the *timings* are not, and the C-1/C-2 argument would only get stronger on slower hardware.
- **No visual or browser verification.** Nothing was rendered; this review concerns test mechanics and arithmetic.
- **INT-01 not examined.** Its gate remains open by design and its 1 declaration / 1 case are correctly excluded from the 76.
- **§7.3 static-output gates not run** beyond the cross-root import proof: I did not run `tsc --listFiles` or grep a production `dist/`, since the preflight concerns execution feasibility of the NEW tests and those gates belong to implementation.
- **Existing-coverage claims in §4.2 and §5.3** were spot-checked at the anchors relevant to the disputed assertions (2007–2019, 2166–2273, 1298–1308, app.spec 249–352), not exhaustively re-read for all 28 rows. Where Revision 5 cites an anchor I did not open, its claim stands as EXT-STATIC.
- **No production code, existing test, dependency or configuration was modified, and nothing was committed or pushed.**
