# WindowCraft P2 M0 — Independent Technical and QA Review of the Revised Specification

**Reviewer:** independent technical/QA reviewer (not the spec author, not the implementer)
**Worktree:** `C:\Users\sovan\Downloads\Code\windowcraft-ai2`
**Branch:** `feature/p17-qa-review`
**Baseline:** `475951beb55ea1842b17a15744cc69577d7bbc7d` — *Complete P1.7.1 sash interaction and accessibility fixes*
**Review date:** 2026-12-06
**Runtime verified:** Node `v22.23.5`, npm `10.9.9`

**Document reviewed:** the requested path `docs/p2-m0-implementation-spec-rev4.md` **does not exist**. The only revision-4 specification on this machine is `../p2-m0-implementation-spec.md`, whose header reads `**Revision:** 4 (supersedes the turn 3 version)` and which contains every identifier this review was asked to examine (`U-05.10`, `S-06`, `P-02`, `B-7`, `KD-2`, `Q-1`…`Q-6`). This review is therefore of that file's content, at revision 4. The filename/location discrepancy is itself recorded as **LO-1**.

Also read: `docs/p2-m0-coverage-audit.md`, `docs/p17.1-qa-report.md`, `docs/p17.1-regression-test-plan.md`, `docs/p17-qa-edge-case-report.md` and `docs/p17.1-qa-audit.md` (for cross-reference only), plus all production source and both spec files.

**Constraints observed:** no production source, existing test, dependency or configuration was modified; Claude's specification was not edited; no M0 test was implemented; no report or evidence file was deleted; the stash was listed but not popped or dropped; nothing was committed or pushed.

---

## 1. Baseline verification

| Check | Command | Result |
| --- | --- | --- |
| Working directory | `pwd` | `/c/Users/sovan/Downloads/Code/windowcraft-ai2` ✓ |
| Branch | `git rev-parse --abbrev-ref HEAD` | `feature/p17-qa-review` ✓ |
| Commit | `git rev-parse HEAD` | `475951beb55ea1842b17a15744cc69577d7bbc7d` ✓ matches expected `475951b` |
| Commit subject | `git log -1` | *Complete P1.7.1 sash interaction and accessibility fixes* ✓ |
| Node version | `node --version` | **`v22.23.5`** ✓ (matches the previously recorded version) |
| npm version | `npm --version` | `10.9.9` ✓ matches `packageManager` |
| Working tree | `git status --porcelain -uall` | `?? docs/…` only — no tracked modification, no stray source file |
| Stash | `git stash list` | `stash@{0}: On feature/p17-qa-review: Freebuff P1.7.1 verified revision B backup` — present, **untouched** |
| Test suite | `npx --no-install ng test --watch=false` | **75 / 75 pass**, 2 files, exit 0 — run **three times** (3.82 s / 2.31 s / 2.29 s) |
| Production build | `npx --no-install ng build` | exit **0**, 8.57 s, with **two budget warnings** (see ME-7) |

The baseline is correct, so the review proceeded. Evidence files written during this review:

- `docs/evidence/p2-m0-review-baseline-suite.log` — 75/75, first run
- `docs/evidence/p2-m0-review-repeat-run-1.log`, `…-run-2.log` — repeated 75/75 (determinism check, F08)
- `docs/evidence/p2-m0-review-probe.log` — the independent DOM/ARIA/pricing probe (78/78 including 3 throwaway probes)

### 1.1 Environment disclosure

This worktree contains no `node_modules`. Test and build execution used a temporary directory **junction** to `C:\Users\sovan\Downloads\Code\windowcraft-3d-configurator\node_modules` (same `package.json` and lockfile; **no install performed**). The junction was removed at the end of the review; the sibling tree was not modified.

Three temporary probe artifacts were created **for measurement only** and removed: `src/app/__review-probe.tmp.spec.ts`, and short-lived files under a throwaway `src/testing/` directory used to answer F07/F08. `dist/` produced by the two builds was deleted. Final `git status` is `?? docs/…` only.

### 1.2 Two specification blockers that this review closes

The specification lists B-1, B-2, U-1, C-1 and U-3 as unresolved. All five are now **resolved from this worktree**:

| Spec item | Spec's position | Verified finding |
| --- | --- | --- |
| **B-1** `475951b` unverifiable (no Git metadata) | "commit identity not independently verified… the user's claim" | **Resolved.** Git metadata is present here; `HEAD` is exactly `475951beb55ea1842b17a15744cc69577d7bbc7d` on `feature/p17-qa-review`. |
| **B-2** No baseline execution | "no M0 baseline execution has been run… all counts STATIC" | **Resolved.** Executed three times: 75/75, exit 0. §1.3's static counts are correct. |
| **U-1 / C-1** "78 not explained by the ZIP" | "Either other spec files exist…, the 78 includes tests added after the baseline, or the report is wrong" | **Resolved, exactly.** `docs/evidence/p171-final-qa-spec.log` shows `p17.1-final-qa.tmp.spec.ts (3 tests)` + 75 = **78 in 3 files**. The 78 was 75 committed + 3 temporary independent probes, since deleted. |
| **U-3** "Existence of hardware clearance tests is QA-reported" | "must be confirmed before the matrix is signed off. This is a blocker" | **Resolved: the test exists.** `it.each` at component spec **line 2007**, title at 2012: *"enforces coupled handle-clearance and jamb limits at $widthMm mm width and clears tracks/meeting stile"* (3 rows). |

Resolving U-3 removes the specification's own sign-off blocker — but simultaneously creates **HI-4**, because the specification cites line 2007 as the *travel* table.

---

## 2. Executive verdict

The revision is a substantial improvement over the turn-3 draft: line references are mostly exact, the label taxonomy is workable, the reachability analysis of the sash divergence (§4.1) is correct and well argued, the decision to exercise pricing through the real `App` rather than an extracted engine is right, and the KD-2 statistic is **numerically exact** (independently reproduced).

It is **not implementable as written**. Three defects are blocking, and two of them are the kind that only surface when the text is executed against the real tree rather than read:

1. **U-05.10 asserts the opposite of the truth.** `aria-valuetext` is present on both sliders with a composed string. A "NEW" test asserting its absence **fails on `475951b`**, violating the specification's own definition of NEW.
2. **The separate verification run cannot be executed.** The prescribed two-file helper split (`src/testing/pricing-reference.ts` + a consumer) is impossible under **both** available runners: extensionless imports fail under `node` (`ERR_MODULE_NOT_FOUND`), and `.ts`-extension imports fail the compiler (`TS5097`) — and because `src/testing/` is inside `tsconfig.app.json`, that failure breaks `ng build`. No runner or command is ever named, and configuration changes are forbidden.
3. **`S-06` carries a `DEFECT-LABELLED` label that the same document three times denies.** §4 (KD-4), §4.1 and §13 C-2 all say the divergence is "not a confirmed defect", and §11's own checklist item forbids "no automatic 'confirmed defect' label".

Beyond those, the specification's `OPT` anchors are wrong in three of five rows, the `S-02` "travel table" does not exist at the cited line, the entire configuration-dropdown surface is unaddressed, and seven proposed tests duplicate existing assertions that the specification's own rule 3 forbids re-testing.

**Verdict: NOT READY for implementation.** It is close — roughly a dozen targeted edits, no architectural rewrite. See §8.

---

## 3. Findings

Severity: **Critical** = the specification as written produces a failing, unexecutable or self-contradictory deliverable. **High** = wrong expected value/reference, missing coverage of a named requirement, or a rule the implementer cannot satisfy. **Medium** = ambiguity forcing an unplanned decision. **Low** = accuracy/hygiene.

| ID | Sev | Finding |
| --- | --- | --- |
| **CR-1** | Critical | `U-05.10` asserts `aria-valuetext` is **absent**; it is present on both sliders. The test fails on the baseline. |
| **CR-2** | Critical | The §5.5-B / §5.6 verification run has no defined runner and its prescribed file layout cannot execute under `node` or `tsc`/`vitest` without a configuration change. |
| **HI-1** | High | §7 / B-7: `src/testing/*.ts` **is** included in the application compilation. The requirement "must not be included in the application build" is not met by the proposed layout. |
| **HI-2** | High | `S-06` is `DEFECT-LABELLED` while §4 (KD-4), §4.1, §13 C-2 and §11 all contradict that label. |
| **HI-3** | High | `OPT` anchors `G-01` (1413), `G-02` (1516) and `G-03` (1590) point at the wrong tests. |
| **HI-4** | High | `S-02` cites a "travel table: 300 → 0.049 m…" at line 2007; that line is the **clearance** table. No travel table exists. |
| **HI-5** | High | The `<select>` configuration surface (values, labels, order, defaults) has **no** coverage anywhere in the matrix — the audit's G1 / R1. |
| **HI-6** | High | Seven "NEW" tests duplicate existing assertions, violating §5.1 rule 3 and §11 ("No duplicate of an EXISTING test is added"). |
| **HI-7** | High | The §11 check "diff against `475951b` checked" cannot detect the new files M0 creates. Demonstrated: `git diff` = 0 lines while 26 untracked entries exist. |
| **ME-1** | Medium | `U-05.11` is `DEFECT-LABELLED` for `aria-valuemin="0"`, which is correct behaviour, and its `inputmode` claim is true only for the sliders (the number inputs have `inputmode="numeric"`). |
| **ME-2** | Medium | `KD-5` states "no `aria-valuetext`", a source inaccuracy that is the root cause of CR-1. |
| **ME-3** | Medium | `U-11`, `U-12`, `U-13` are allocated to files but have no assertion-level definition or expected strings. |
| **ME-4** | Medium | ID series gaps: `D-04`–`D-07` and `A-01`–`A-07` appear nowhere and are never reconciled (U-2 defers to nobody). |
| **ME-5** | Medium | Pricing coverage omits option independence (the audit's R4 second half) and leaves tie values TBR although they are observable now. |
| **ME-6** | Medium | `P-04` ("label only, no assertion on commercial value") is not a characterisation test — it can assert nothing. |
| **ME-7** | Medium | §11 has **no** build-verification item and **no** repeated-run item; the baseline production build already exceeds both budgets as warnings. |
| **ME-8** | Medium | `S-03` (8-combination clearance sweep) partially duplicates the existing clearance table at 2007. |
| **ME-9** | Medium | `KD-6` is promised "a DEFECT-LABELLED test or an explicit deferral" but has no test ID at all; `KD-1`'s only treatment is the assertion-free `P-04`. |
| **LO-1** | Low | The reviewed file is not at the requested path `docs/p2-m0-implementation-spec-rev4.md`; content lives at `../p2-m0-implementation-spec.md`. |
| **LO-2** | Low | `KD-5`'s anchor `app.html 120–148` stops before `aria-describedby` at line 150. |
| **LO-3** | Low | `U-05.6`'s anchor `App spec 311–325` stops before the assertions at 326–329. |
| **LO-4** | Low | No slider sets a `value` *attribute* (Angular binds the property); assertions using `getAttribute('value')` would see `null`. |
| **LO-5** | Low | `PTR-12` ("`pointercancel` release count is one") may duplicate the `pointercancel` path already asserted at 2166. |
| **LO-6** | Low | `G-02a` and `G-01` are the same test (the 1680 table), so one ID is redundant. |

---

## 4. Source evidence

Each finding below is backed by a command against `475951b` or by an executed probe. Probe output is in `docs/evidence/p2-m0-review-probe.log`.

### CR-1 — `aria-valuetext` is present, not absent

`src/app/app.html` binds it on **both** sliders:

```html
126:  [attr.aria-valuetext]="frontSashPercent + '% of track (max ' + maxFrontSashPercent + '%)'"
148:  [attr.aria-valuetext]="backSashPercent + '% of track (max ' + maxBackSashPercent + '%)'"
```

Executed against the real template at 1200 × 1000:

```
sliders@0/0  front.aria-valuetext = "0% of track (max 100%)"
             back .aria-valuetext = "0% of track (max 100%)"
sliders@65/0 front.aria-valuetext = "65% of track (max 100%)"
             back .aria-valuetext = "0% of track (max 35%)"
```

This is independently corroborated by `docs/p17.1-qa-report.md` §3.3, whose **live Chromium** table records `"0% of track (max 100%)"` and `"65% of track (max 100%)"` on revision B.

A test written as `expect(slider.getAttribute('aria-valuetext')).toBeNull()` therefore **fails on the baseline**, so the item cannot be labelled `NEW` under §0 ("written to pass on `475951b` without any production change"). The correct characterisation is the **content** of the attribute, which is currently unasserted (`grep -c aria-valuetext src/app/app.spec.ts` → **0**).

### CR-2 — the verification run cannot execute

`node` 22.23.5 strips TypeScript types, so a **self-contained** `.ts` file runs directly. The prescribed design is not self-contained (`src/testing/pricing-reference.ts` consumed by a grid):

```
$ node src/testing/__probe_import.ts            # extensionless relative import
code: 'ERR_MODULE_NOT_FOUND'
url:  'file:///C:/.../src/testing/__probe_ref'

$ node src/testing/__probe_import2.ts           # import "./__probe_ref.ts"
(node:13708) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type … is not specified
PROBE import ok: 60000.00

$ npx tsc -p tsconfig.app.json --noEmit
src/testing/__probe_import2.ts(1,26): error TS5097: An import path can only end with
a '.ts' extension when 'allowImportingTsExtensions' is enabled.
TSC2_EXIT=2
```

Both escape hatches are closed:

- extensionless → `node` fails at runtime;
- `.ts` extension → `tsc` fails, and because `src/testing/` is inside `tsconfig.app.json`'s `include`, the failure breaks `ng build`;
- `allowImportingTsExtensions` would require a `tsconfig` edit, which §2 and §7 forbid;
- §5.5 says the command is "defined in the baseline record" — i.e. it does not exist yet, and §11 then requires that run to have been executed. The acceptance criterion is circular.

**U-5 / Q-3 can be closed immediately:** a self-contained grid over the *exact* 9,996,401-pair domain runs in **1.63 s** (real 1.71 s) on Node 22.23.5, against a 10-second target and a current suite of ~2.3–3.8 s. The premise "too large for the default suite" is not supported by measurement.

### CR-1/Q-3 bonus — KD-2's statistic is exact

The specification's KD-2 figure was reproduced from first principles (production `toFixed(2)` vs exact half-up rounding in integer arithmetic):

```json
{"total":9996401,"mismatches":1690798,"pct":"16.914","ms":1631,
 "downSamples":["301x301 prod=1359.01 ref=1359.02",
                "301x303 prod=1368.04 ref=1368.05",
                "301x309 prod=1395.13 ref=1395.14", …]}
```

`1,690,798 / 9,996,401 = 16.914 %` — the specification's "about 17 % (1,690,798 of 9,996,401)" is **correct to the unit**. This is the strongest part of the document.

### HI-1 — `src/testing/` is inside the application compilation

`tsconfig.app.json`:

```json
"include": ["src/**/*.ts"],
"exclude": ["src/**/*.spec.ts"]
```

With a helper present at `src/testing/__probe_helper.ts`:

```
$ npx tsc -p tsconfig.app.json --noEmit --listFiles
C:/.../src/app/app.ts
C:/.../src/testing/__probe_helper.ts        ← included in the app program
TSC_EXIT=0

$ npx ng build --configuration development
BUILD_EXIT=0     (8 files in dist)
$ grep -rl "ZZPROBE_HELPER_MARKER_9F3A" dist     → no match
```

So the accurate statement — which the specification should adopt — is: **helpers are type-checked by the application build but tree-shaken out of the emitted bundle.** There is no runtime payload risk, but a type error in a helper fails `ng build`, and the specification's §7 requirement is not satisfied on the "compilation" reading. B-7 is answerable now: **no, `tsconfig.app.json` does not exclude `src/testing/`.**

### HI-2 — `S-06` label contradiction

| Location | Text |
| --- | --- |
| §4, KD-4 row | "Characterise both paths (A-08, A-09). **Not classified as a confirmed defect.**" |
| §4.1 | "This is a finding about **reachability, not a confirmed defect**." |
| §13 C-2 | "M0-05 asks that divergence **not be called a defect**… Followed M0-05." |
| **§5.4, S-06** | "NEW, **DEFECT-LABELLED**" |
| §11 checklist | "A-08 and A-09 both characterised; reachability stated; **no automatic 'confirmed defect' label**." |

The underlying source supports the "not a defect" reading. `syncSashOpenState` (line 1997) has three branches; the simultaneous branch is a deterministic precedence rule:

```ts
} else {
  nextFront = candidateFront;
  nextBack = Math.min(candidateBack, Math.max(0, 1 - nextFront));
}
```

Front priority then rear clamp is a defined policy, and it writes the clamped values back through the model signals. Nothing here is a defect. **The assertion is worth adding; the label must be removed** (or §4/§4.1/§11 must be rewritten — but then the label misrepresents the code).

### HI-3 — `OPT` anchors point at the wrong tests

Title lines recovered from each `it.each` table:

| Cited | Actual table at that line | Title | Correct citation |
| --- | --- | --- | --- |
| `G-01` → **1413** | bucket reuse | "reuses unaffected geometry buckets for $label ($expectedReplaced replaced, $expectedReused reused)" | frame presets are at **1680** (5 rows, title 1757) |
| `G-02` → **1516** | hardware clamps | "enforces exact hardware clamp boundary at $label" | glass presets are at **1820** (4 rows, title 1862) |
| `G-03` → **1590** | dimension toggles | "keeps live geometry count bounded at 32 across repeated dimension toggles…" | no preset-bounding test exists |
| `G-02a` → **1680→1757** | frame presets ✓ | correct — but it is the *same test* as the corrected `G-01` | merge the two IDs |
| `G-04` → 1197, 1253 | coalescing ✓ | correct | — |

An implementer following `G-01`/`G-02` would cite a geometry-cache test and a clamp-boundary test as evidence that the *preset tables* are covered. In this case the preset tables genuinely are covered (an unlucky-but-harmless mapping), but the references are wrong and must be corrected before they are used as a "do not duplicate" exemption.

### HI-4 — `S-02`'s travel table does not exist at 2007

```
2007:  it.each([            → 3 rows
2011:  ])(
2012:  'enforces coupled handle-clearance and jamb limits at $widthMm mm width and
        clears tracks/meeting stile'
```

That is the clearance table (audit C31), not a travel table. `S-02`'s claimed values — `300 → 0.049 m`, `1200 → 0.499 m`, `4000 → 1.899 m` — are asserted nowhere as a table; the travel quantity is computed at line 1136 (`maxSashTravelM = Math.max(0, trackSpan - sashWidth - SASH_HANDLE_CLEARANCE)`) and used in assertions at 2038–2046. If `S-02` is to be `EXISTING`, the citation must point at a test that actually asserts those numbers; otherwise the row must become `NEW`. As written, the "no duplication" claim for travel rests on a mis-citation.

### HI-5 — the dropdown surface is unaddressed

Executed against the real template:

```
select#frameColor  value=Anthracite  selectedIndex=0  label="Frame colour"
  options: Anthracite, White, Jet Black, Aluminium Grey, Golden Oak
select#glassType   value=Double Glazing  selectedIndex=0  label="Glass type"
  options: Double Glazing, Triple Glazing, Laminated Safety Glass, Tinted Solar Glass
```

Nothing in the matrix covers this. `U-11` is scoped to "2D aria-label, figcaption, hint and estimate note strings"; `D-03` to dimension strings; `G-01`…`G-04` to the component's *material maps*. `grep -c` over `app.spec.ts` for `option`, `select` (lower-case), `aria-label`, `role=`, `field__value`, `sashes-hint`, `aria-valuemin`, `aria-describedby`, `aria-live`, `aria-atomic` returns **0 for every one**.

This is the audit's G1 and R1, and it is the gap with the highest P2 leverage: P2 M0 exists to characterise the configuration surface before M1/M2 extend it. A renamed or dropped `<option>` in `app.html` passes all 75 tests **and** all 27 proposed new ones.

### HI-6 — duplicates (list with the existing assertion that already covers each)

| Proposed | Spec's own note | Existing coverage that makes it a duplicate |
| --- | --- | --- |
| `P-02` "price does not change on sash movement" | anchor: "App spec 249 (asserts price unchanged)" | `app.spec.ts` 249 asserts `18000.00` at 0/0, at 65/35, after a clamp, and after reset — **four** times |
| `D-09` "second placeholder case (same arithmetic, different size pair)" | "same arithmetic" | `A5` already computes `(w*h*0.015).toFixed(2)` for 6 pairs, incl. min 300×300 = `1350.00` and max 4000×3000 = `180000.00` |
| `RST-01` "reset button disabled when both sashes are 0" | `app.html` 158–166 | 249 asserts `resetButton.disabled === true` initially and after reset, `false` when open |
| `U-05.3` "native max and aria-valuemax in sync after every change" | NEW | 249 asserts `frontSlider.max === frontSlider.getAttribute('aria-valuemax')` and the same for rear, at 0/0, 65/35 and the fractional 0.505/0.495 state |
| `U-05.4` "value and aria-valuenow in sync" | "partly covered by App spec 249" | 249 asserts `backSlider.value === String(aria-valuenow)` and the numeric pair at every step |
| `S-05` "rear-first drag direction" | anchor 2091–2169 | component spec 2274 drags the **rear** sash with the real raycaster (`backSashOpen() > 0.1`) |
| `G-02a` | 1680 → 1757 | the same test as `G-01`; two IDs, one behaviour |

§5.1 rule 3 ("A behaviour already covered by an EXISTING test is not re-tested") and §11 ("No duplicate of an EXISTING test is added") are both violated. Note that `P-02` and `D-09` are duplicates **by the specification's own notes**, which makes them straightforward corrections rather than judgement calls.

### HI-7 — the checklist cannot see new files

```
$ git diff 475951b --stat | wc -l
0
$ git status --porcelain -uall | wc -l
26
```

In this tree, 26 files exist that `475951b` does not contain, and `git diff` reports **nothing** — because `docs/` is untracked. M0 creates 9 new spec files plus 2 helpers, all untracked until commit. The §11 item "Only permitted files changed (§7); diff against `475951b` checked" therefore cannot fail when a forbidden *new* file is added. The check must be `git status --porcelain -uall` (plus a path allow-list), or `git add -N` before diffing.

### ME-1 — `U-05.11` labelling

```
sliders:      aria-valuemin = "0"     inputmode = null
#width:       inputmode = "numeric"
#height:      inputmode = "numeric"
```

`aria-valuemin="0"` is on the sliders and is **correct**; asserting it is a legitimate gap-filler but it characterises no defect, so `DEFECT-LABELLED` is wrong. "`inputmode` is absent" is true for `#frontSashOpen`/`#backSashOpen` and **false** for `#width`/`#height`, so the assertion must name its elements or it will be read as a page-level claim.

### ME-2 — KD-5's source claim

§4 KD-5: "Slider ARIA gaps: **no `aria-valuetext`**, no `aria-valuemin` assertion, no `inputmode` assertion — `app.html` 120–148". Two of the three are *test* gaps; the first is stated as a *source* gap and is false. This sentence is what CR-1 inherits.

### ME-7 — build and repeat coverage; budget warnings already present

```
$ npx ng build
▲ [WARNING] bundle initial exceeded maximum budget. Budget 500.00 kB was not met
  by 375.72 kB with a total of 875.72 kB.
▲ [WARNING] src/app/app.css exceeded maximum budget. Budget 4.00 kB was not met
  by 3.05 kB with a total of 7.05 kB.
BUILD_EXIT=0
```

The build passes, but **at baseline it already exceeds both budgets as warnings**. A future checklist item "build passes" would therefore be insensitive to a large regression until the 1 MB hard error. The item must specify exit code **and** a warning-tolerance decision. Separately, §11 contains no repeated-run item despite F08 asking for one; three consecutive 75/75 runs (3.82 s, 2.31 s, 2.29 s) establish determinism on this machine.

### ME-5 / ME-6 / ME-9 — pricing and defect-treatment holes

Observed prices (real `App`, real inputs, `toFixed(2)`):

| width × height | product | model value | rendered |
| --- | --- | --- | --- |
| 1200 × 1000 | 1,200,000 | 18000 | `18000.00` |
| 300 × 300 | 90,000 | 1350 | `1350.00` |
| 4000 × 3000 | 12,000,000 | 180000 | `180000.00` |
| 4000 × 1000 | 4,000,000 | 60000 | `60000.00` ← **confirms the M0-07 correction** |
| 1201 × 999 | 1,199,799 | 17996.985 | `17996.99` (rounds **up**) |
| 301 × 301 | 90,601 | 1359.0149999999999 | `1359.01` (rounds **down** — the KD-2 tie) |
| 333 × 333 | 110,889 | 1663.335 | `1663.34` (rounds up) |
| 999 × 1001 | 999,999 | 14999.984999999999 | `14999.98` |

- **Option independence** is measurable and currently unasserted: all five frame colours and all four glass types render `18000.00` at 1200 × 1000. The specification's `P-02` covers only *sash* movement.
- **Tie values are observable today**, so `P-03`'s "TBR" is unnecessary: `301 × 301 → "1359.01"` (down) and `333 × 333 → "1663.34"` (up) are the same mathematical tie resolved in opposite directions. That pair is the ideal `DEFECT-LABELLED` sample.
- `P-04` "pricing rule is placeholder (label only, no assertion on commercial value)" describes a comment, not a test. Either it asserts the coefficient `0.015` in a named test, or it should be dropped.
- `KD-6` (§4) promises a test ("Characterise") but has **no ID row**; its only partial coverage is `RST-01`, which asserts disabled-at-0, not "enablement depends on both sash values, not on 3D state". §4's preamble ("Each has a DEFECT-LABELLED test or an explicit deferral") is false for KD-6.
- `9,996,401 = 3701 × 2701` ✓ the domain arithmetic in KD-2 is correct.

---

## 5. Review of F01–F08

### F01 — `U-05.10` expects `aria-valuetext` to be absent → **FALSE (Critical)**

Verified three ways: the template binding at `app.html` 126/148; executed probe output (`"65% of track (max 100%)"`, `"0% of track (max 35%)"`); and the P1.7.1 QA report's live-Chromium table (§3.3), which records the same strings on revision B. The assertion must be inverted into a content assertion. `KD-5` must be reworded so it no longer claims the attribute is missing.

### F02 — does the spec protect dropdown values, labels, ordering and defaults? → **NO (High)**

It protects the *preset maps* densely (component 1680 / 1820) and the *default initial values* reaching the component (`A3`). It protects the *rendered option surface* not at all: no option count, no ordered `value` list, no label text, no `selectedIndex`, no `label[for]`. Confirmed by grep: `option` and `select` each appear **0** times in `app.spec.ts`. This is exactly the audit's G1 → R1 and remains the single largest gap in the proposed matrix. My probe supplies the expected values verbatim, so the test is cheap to specify.

### F03 — missing or inconsistent test IDs → **YES, multiple (Medium/High)**

| Issue | Detail |
| --- | --- |
| `D-04`, `D-05`, `D-06`, `D-07` | absent from the document entirely; the series jumps `D-03 → D-08`. No note explains the removal, and `U-2` ("Any ID from the turn 3 matrix not listed in §5 must be reconciled") names no owner or mechanism. |
| `A-01` … `A-07` | absent; only `A-08`/`A-09` exist, and `A-08` has no row of its own — it is reachable only through `S-06`. |
| `U-11`, `U-12`, `U-13` | allocated in §5.2 with a one-line topic and **no** assertion, expected value or file-level case list. |
| `KD-6` | promised a test; no ID exists. |
| `G-01` vs `G-02a` | two IDs for one test. |
| `S-06` | appears exactly **once** in the whole document (its own row) — it is never audited by §11's "DEFECT-LABELLED tests are labelled" item in any specific way. |

§5.2's consistency claim is weaker than it reads: "No ID appears in two files. Each series has one owning file. U-05, U-11, U-12 and U-13 are all allocated" only checks **four** IDs; the remaining ~55 rows are unchecked, and the turn-3 matrix needed to close the series is not available in this worktree, so completeness cannot be independently verified. **Stated limitation:** the turn-3 specification is unavailable, so I cannot say which IDs were dropped deliberately — only that `D-04`–`D-07` and `A-01`–`A-07` leave unexplained holes in a document that otherwise numbers contiguously.

### F04 — `S-06` `DEFECT-LABELLED` vs "not a confirmed defect" → **CONTRADICTION (High)**

See HI-2. The divergence is a deterministic precedence rule with model write-back, reachable only by a direct simultaneous component write that the App UI cannot produce. It is not a defect. The label is also refused by §11's own checklist item. Correction: `S-06` → `NEW` (unlabelled), with the reachability sentence from §4.1 quoted in the test's comment.

### F05 — pricing characterisation coverage → **PARTIAL (Medium)**

| Aspect | Status |
| --- | --- |
| Default 1200×1000 → `18000.00` | covered (`A2`, `P-01`) |
| Minimum 300×300 → `1350.00` | **already covered** by `A5`'s "zero" row (not by any pricing ID) |
| Maximum 4000×3000 → `180000.00` | **already covered** by `A5`'s "above maximum" row |
| 6-digit formatting, no separators, no currency | **already covered** by the same `A5` row |
| Fractional/tie rounding | `P-03` planned, values TBR — but observable (see ME-5) |
| Rounding *inconsistency* (tie up vs tie down) | not covered; the strongest defect characterisation available |
| Option independence (5 colours × 4 glass) | **missing** |
| Sash independence | `P-02` — but it is a duplicate of `A6` |
| `D-08` 4000×1000 → `60000.00` | arithmetic **verified correct**; adds a new pair but no new behaviour |

So the pricing block is simultaneously over-provisioned (three duplicate IDs) and under-provisioned (option independence, tie inconsistency).

### F06 — duplicated coverage → **CONFIRMED (High)**

- **`P-02`**: the specification's own anchor column says "App spec 249 (asserts price unchanged)". That is a self-declared duplicate.
- **Hardware clearance**: `S-03` (new, 8 combinations) overlaps the existing 3-row clearance table at 2007, which already asserts track/meeting-stile clearance at 300/1200/4000 mm. The new axis (opening combinations at fixed size) is legitimately different, but the row should say so explicitly instead of calling the existing test "QA-reported".
- **Native slider maximum sync**: `U-05.3` and `U-05.4` re-assert what `A6` already pins at three distinct states plus the fractional case. `U-05.1`, `U-05.2`, `U-05.5`–`U-05.8` are correctly marked EXISTING — so the block contains both labels for the same behaviour, which is the structural error.
- **Reset behaviour**: `RST-01` duplicates `A6`'s disabled-state assertions.
- **Rear drag**: `S-05` duplicates the committed real-raycaster rear drag at 2274.
- **`G-02a`** vs **`G-01`**: same test.

### F07 — fingerprint algorithm, expected values, verification command, runtime, acceptance criteria

| Element | Assessment |
| --- | --- |
| **Algorithm** (FNV-1a 32-bit over vertex/index arrays, TypeScript, no `node:crypto`) | **Sound and justified.** `@types/node` is indeed absent (`package.json` has no `@types/node`; `tsconfig.app.json` sets `"types": []`), so `node:crypto` would not type-check. `Math.imul`-based FNV-1a is exactly implementable in pure TS. |
| **Expected values** | **Not stated.** No fingerprint constant, no target geometry set, no expected hash. Without a pinned value the test only proves "the hash is stable within one run", which `C06`/`C23` already achieve more meaningfully via counts. Either pin the digest per geometry slot, or state the acceptance criterion explicitly (e.g. "hash unchanged across a no-op signal write, changed after a dimension rebuild"). |
| **Verification command** | **Undefined, and the layout is unexecutable** (CR-2). |
| **Runtime** | **Measured and fine.** Whole 9,996,401-pair grid: **1.63 s**. Fingerprinting 32 geometries (≤ 6,424 triangles total) is microseconds-to-milliseconds. The 10 s target is comfortably met either way; the "TBR" is unnecessary, and the argument for segregating it from the default suite does not hold on measurement. |
| **Acceptance criteria** | **Circular.** §5.5 defers the command to the baseline record; §11 requires the run to have happened. There is no stated pass condition for the grid beyond "counts recorded", and no tolerance. |

Additional: the grid's only purpose is to record KD-2's counts — which I have now reproduced exactly — so the grid is a **one-off measurement**, not a regression test. If it is kept, say so, and state where the number is recorded rather than implying it runs on every M0 verification.

### F08 — completion checklist

| F08 item | Present? | Assessment |
| --- | --- | --- |
| Untracked file detection | **NO** | "diff against `475951b` checked" returns 0 lines in a tree with 26 untracked files (HI-7). M0's entire output is untracked. **Must** become `git status --porcelain -uall` + allow-list. |
| Repeated successful runs | **NO** | No item. Three consecutive 75/75 runs here (2.29–3.82 s) show the baseline is deterministic; the checklist should require ≥ 2 runs of the extended suite. |
| Build verification | **NO** | Not an item anywhere, although §7/B-7 raises the bundle question. Baseline `ng build` exits 0 with **two budget warnings already exceeded** (ME-7). Needs an explicit item, with a warning-tolerance decision. |
| Test-only code excluded from production bundle | **PARTIAL** | The mechanism was never verified. Verified here: type-checked **yes**, bundled **no**. The checklist item must be split accordingly (HI-1). |
| Labelling of DEFECT-LABELLED tests | present | Fails as written because `S-06` would be mislabelled and `U-05.11` is mislabelled (HI-2, ME-1). |
| "Only permitted files changed" | present but unsound | See untracked detection. |
| "No duplicate of an EXISTING test" | present but violated | HI-6. |
| "QA claims 75/75 and 78/78 compared" | present | Now closable: 75/75 reproduced; 78/78 explained. |
| "Baseline `475951b` confirmed" | present, caveated | Closable here (B-1). |

---

## 6. Reconciliation of the 14 coverage-audit recommendations

`R1`–`R14` are from `docs/p2-m0-coverage-audit.md` §6. Status key: **Covered** = the matrix addresses the gap adequately; **Partial** = addressed with a defect; **Absent** = no matrix row addresses it.

| # | Audit recommendation (gap) | Spec IDs that touch it | Status | Comment |
| --- | --- | --- | --- | --- |
| R1 | Configuration option surface — values, order, labels, defaults (G1) | none | **Absent** | Highest-leverage omission. `U-11`/`D-03` are about other strings. |
| R2 | Sash readout consistency — `.field__value`, `aria-valuetext` content, `#sashes-hint` (G3) | `U-05.10`, `U-05.11` | **Partial (wrong)** | `U-05.10` inverted; `.field__value` and `#sashes-hint` still unasserted. |
| R3 | Accessibility contract — 2D/canvas labels, `role="status"`, `aria-live`/`aria-atomic`, `label[for]`, `aria-describedby` (G3) | `U-11`, `U-12` | **Partial** | Allocated, but no expected strings and no assertion list. Values verified and supplied in §7 below. |
| R4 | Price table + display format + option invariance (G2, G14) | `P-01`…`P-04`, `D-08`, `D-09` | **Partial** | Table and format yes (mostly already covered by `A5`); **option invariance absent**; ties TBR. |
| R5 | Dimension in-progress contract — whitespace, `"Infinity"`, raw text until blur (G13) | none | **Absent** | `D-03` is display strings only. |
| R6 | Sash state survives dimension edits (G4/G12 margin) | none | **Absent** | — |
| R7 | Option change while a sash is open (G4) | none | **Absent** | P1.7 regression plan R09 step 3 required this explicitly. |
| R8 | Dimension change while custom-zoomed (G5) | none | **Absent** | `L-05` only covers ordinary resize/zoom. |
| R9 | Dimension change during an active drag (G6) | none | **Absent** | `C22`'s `clearWindowAssembly()` path is the target. |
| R10 | Pointer-path boundary clamp — rear at 1.0, front drag stays 0 (G10) | none | **Absent** | Only the model path (`C31`) exists. |
| R11 | Non-finite sash inputs, `resetSashPositions()` no-op guard (G11) | none | **Absent** | `D-01`/`D-03` are dimensions. |
| R12 | Device pixel ratio — `min(dpr, 2)`, DPR-change detection (G7) | none | **Absent** | `handleResize` (line 1915–1930) is the target. |
| R13 | Context-restore failure path — environment factory throws (G8) | none | **Absent** | `handleContextRestored`'s `catch` is untested. |
| R14 | Teardown edges — destroy during drag, idempotent `dispose()`, `scene === null` (G9) | none | **Absent** | `L-09` is the ordinary destroy. |
| — | Split bundled `C34` (P1.7.1 F-5) | none | **Blocked by §2** | Correctly not proposed: §2 forbids editing existing specs, so the split cannot happen in M0. Needs separate authorisation. |

**Net: 0 fully covered, 3 partial, 10 absent, 1 blocked by the M0 constraints.**

This is not a criticism of the specification's overall ambition — it proposes 27 new tests, and several address behaviours my audit did not raise (middle-button rejection `PTR-04`, `defaultPrevented` pass-through `PTR-05`, foreign `lostpointercapture` `PTR-08`, projection-mode thresholds `PTR-10`/`PTR-11`, console cleanliness `U-13`, camera-after-orbit `L-10`). Those are genuine additions and should be kept. The problem is **allocation**: ~60 % of the new budget goes to behaviours already pinned or to re-statements of `A6`/`C34`, while the ten risk-bearing gaps P2 M0 was created to close receive nothing.

---

## 7. Recommended final test matrix

Rules: nothing below re-asserts an existing assertion; every "Add" names the exact file; every expected value is one I measured on `475951b`.

### 7.1 Keep as specified (11)

| ID | File | Note |
| --- | --- | --- |
| `U-13` | `window-preview-3d.console.spec.ts` | Assert zero `console.error`/`console.warn` across the interaction set. Baseline probe produced none. |
| `S-03` | `window-preview-3d.clearance.spec.ts` | Keep the 8-combination sweep; rewrite the note to "complements the existing 3-row width sweep at 2007 (opening axis), does not replace it". |
| `S-06` | `window-preview-3d.sash-sync.spec.ts` | **Remove `DEFECT-LABELLED`.** Assert front=1, back=1 in one write → applied 1.0 / 0.0. |
| `S-07` | `app.slider-characterisation.spec.ts` | Assert the DOM write-back string equals `aria-valuenow` after an over-max input. |
| `P-03` | `app.pricing.spec.ts` | Keep, with measured values: `301×301 → "1359.01"` **and** `333×333 → "1663.34"` — same tie, opposite direction. This is the defect characterisation. |
| `L-10` | `window-preview-3d.controls.spec.ts` | Camera distance/position changes on a background orbit; openings unchanged. |
| `PTR-04` | `window-preview-3d.pointer.spec.ts` | `button: 1` rejected (`event.button !== 0`, line 614). |
| `PTR-05` | same | `defaultPrevented === false` on a non-primary button (the guard returns before `preventDefault`). |
| `PTR-08` | same | `lostpointercapture` for a foreign id does not end an active drag. |
| `PTR-10`, `PTR-11` | `window-preview-3d.drag.spec.ts` | `planeDot` 0.25 threshold; `intersectDragPlane` null below `|ray·n| < 0.1` (line 2169). |

### 7.2 Keep with corrected content (5)

| ID | Correction |
| --- | --- |
| `U-05.10` | **Invert.** Assert content: at 0/0 both read `"0% of track (max 100%)"`; after front 65 → front `"65% of track (max 100%)"`, rear `"0% of track (max 35%)"`. Remove `DEFECT-LABELLED`. |
| `U-05.11` | Drop `DEFECT-LABELLED` for `aria-valuemin`; scope the `inputmode` assertion to `#frontSashOpen`/`#backSashOpen` and note that `#width`/`#height` carry `inputmode="numeric"`. |
| `U-11` | Specify expected strings: caption `"Two-panel slider · 1200 × 1000 mm · Anthracite · Double Glazing"`; 2D `aria-label` `"Preview of a two-panel sliding window, 1200 by 1000 millimetres, Anthracite frame, Double Glazing."`; `#width-hint` / `#height-hint` / `#sashes-hint` (`"…max: front 100%, rear 100%; combined up to 100%."`); `.field__value` `"0%"` / `"65%"`. |
| `U-12` | Specify: canvas `role="img"` + `aria-label="3D preview of the window frame"`; `.preview-fallback` `role="status"` (assert via the `C01` failure path, not the happy path); `.quote__amount` `aria-live="polite"` `aria-atomic="true"`; every `input`/`select` has a `label[for]` (6/6 measured). |
| `P-01` | Merge `P-01` + `P-02` + option independence into one table: formula rows **and** all 5 colours × all 4 glasses → `18000.00`. Use `.value`-property-free assertions (price is text). |

### 7.3 Drop — duplicates, forbidden by §5.1 rule 3 (8)

`P-02` (duplicate of `A6`), `D-09` ("same arithmetic, different pair"), `RST-01` (duplicate of `A6`), `U-05.3`, `U-05.4` (both duplicate `A6`'s `max`/`aria-valuemax`/`value`/`aria-valuenow` assertions), `S-05` (duplicate of `C34` rear drag), `G-02a` (same test as `G-01`). Also drop `P-04` unless it asserts `0.015` in a named test.

Optional: `U-05.9` (rear-first maximum) is technically new but nearly free — keep only if the block is being rewritten anyway. `PTR-12` should be checked against `C33`'s `pointercancel` path and dropped if redundant.

### 7.4 Add — the absent audit gaps (11)

| New ID | File | Behaviour | Measured / source anchor |
| --- | --- | --- | --- |
| `OPT-01` | `app.dom-strings.spec.ts` | `#frameColor`: 5 options in order `Anthracite, White, Jet Black, Aluminium Grey, Golden Oak`; `#glassType`: 4 options `Double Glazing, Triple Glazing, Laminated Safety Glass, Tinted Solar Glass`; `selectedIndex === 0` and `select.value` = default for both | measured; `app.html` 81–107 |
| `DIM-01` | `app.dom-strings.spec.ts` | `" 1200 "` accepted on commit; `"Infinity"` → `1200`; out-of-range typing clamps the model/preview/price immediately while the field keeps raw text until blur | `app.ts` 143–171 |
| `PRC-01` | `app.pricing.spec.ts` | Price invariance across all frame colours and glass types at fixed size | measured: all `18000.00` |
| `OPT-02` | `window-preview-3d.option-sash.spec.ts` | Frame colour and glass type changed with front at 0.6 → 0 disposals, 0 rebuilds, `sashFrontGroup.position.x` unchanged, 1 render each | `C28`/`C29` run at 0/0 only |
| `SES-01` | `window-preview-3d.zoom-resize.spec.ts` | `dollyIn`, then width 1200→2400: zoom **ratio** preserved, azimuth/elevation unchanged, exactly 1 rebuild | `handleResize` / `updateCameraOnResize` |
| `SES-02` | `window-preview-3d.drag-resize.spec.ts` | Real-raycaster drag active, then width change → `activeSashDrag === null`, `releasePointerCapture` called for that id, `controls.enabled === true`, no jump | `clearWindowAssembly` 2444 |
| `SASH-01` | `window-preview-3d.drag.spec.ts` | Rear at 1.0 (model writes), drag front 80 px → front stays exactly 0, rear stays 1, controls restored | `handlePointerMove` 651–680 |
| `SASH-02` | `window-preview-3d.sash-sync.spec.ts` | `frontSashOpen = NaN`, `backSashOpen = Infinity` → both 0, sum ≤ 1, positions finite; `resetSashPositions()` at 0/0 schedules no render | `syncSashOpenState` 1997; `resetSashPositions` 1954–1957 |
| `SES-03` | `window-preview-3d.dpr.spec.ts` | `devicePixelRatio = 3` → `setPixelRatio(2)`; DPR-only change re-applies; unchanged DPR + unchanged size does nothing | `handleResize` 1915–1930 |
| `SES-04` | `window-preview-3d.restore-fail.spec.ts` | Context lost → factory throws on restore → `unavailable()` true, fallback visible, no duplicate listeners, renderer disposed once | `handleContextRestored` catch |
| `SES-05` | `window-preview-3d.teardown.spec.ts` | Destroy during a drag releases capture and re-enables controls; after destroy `scene === null`; second `dispose()` neither throws nor double-disposes | `dispose` 2476 |

### 7.5 Totals

| Bucket | Count |
| --- | --- |
| Retained from the specification, unchanged | 11 |
| Retained with corrected content | 5 (`U-05.10`, `U-05.11`, `U-11`, `U-12`, merged `P-01`) |
| Retained but optional (`U-05.9`, `D-03`, `D-08`, `PTR-12`) | 4 |
| Dropped — spec-NEW duplicates / non-tests | 7 (`P-02`, `D-09`, `RST-01`, `U-05.3`, `U-05.4`, `S-05`, `P-04`) |
| Dropped — redundant EXISTING ID | 1 (`G-02a`, same test as `G-01`) |
| Added — absent audit gaps | 11 |
| **Total new tests** | **31** (20 retained + 11 added) |

Honest headline: this matrix is **larger**, not smaller, than the specification's 27 new tests. That is the correct trade — ten risk-bearing gaps for P2 are covered and eight duplicative or assertion-free items are removed — but it should not be sold as a reduction. If the M0 test budget is fixed at 27, tier the additions: **Phase A (5)** `OPT-01`, `PRC-01`, `SASH-01`, `SES-02`, `SES-05`; **Phase B (6)** `SES-01`, `SES-03`, `SES-04`, `SASH-02`, `OPT-02`, `DIM-01`.

Files: **9** new spec files, consolidated from the specification's 9 — `app.dom-strings.spec.ts`, `app.pricing.spec.ts`, `app.slider-characterisation.spec.ts`, `window-preview-3d.pointer.spec.ts`, `window-preview-3d.drag.spec.ts`, `window-preview-3d.sash-sync.spec.ts`, `window-preview-3d.clearance.spec.ts`, `window-preview-3d.option-sash.spec.ts`, `window-preview-3d.lifecycle.spec.ts` (absorbs console-clean `U-13`, `L-10`, `SES-01`…`SES-05`). The existing `app.spec.ts` and component spec are untouched, so §2's constraint holds.

---

## 8. Remaining blockers and required specification corrections

### 8.1 Blocking (must be fixed before Antigravity starts)

| # | Correction | Owner |
| --- | --- | --- |
| 1 | **`U-05.10`**: replace "`aria-valuetext` is absent" with the content assertion; remove `DEFECT-LABELLED`. Fix `KD-5`'s wording so it says *test* gap, not *source* gap. | Spec author |
| 2 | **`CR-2`**: specify the verification runner. Viable with zero configuration change: **one self-contained `src/testing/pricing-grid.ts`** (no relative imports) executed as `node src/testing/pricing-grid.ts` — measured 1.63 s. If a shared `pricing-reference.ts` is wanted, it must be run through `ng test` (not `node`), and then the "separate run" framing is unnecessary. State the exact command and the pass criterion in §5.5, not in a future baseline record. | Spec author |
| 3 | **`HI-1`**: replace B-7's open question with the verified fact — `src/testing/*.ts` is **type-checked** by `tsconfig.app.json` but **not bundled** — and state the requirement in those terms. | Spec author |
| 4 | **`HI-2`**: remove `DEFECT-LABELLED` from `S-06`; align §4 KD-4, §4.1, §13 C-2 and §11. | Spec author |
| 5 | **`HI-3`**: correct `G-01 → 1680`, `G-02 → 1820`; delete `G-03`'s 1590 citation or re-anchor it; merge `G-02a` into `G-01`. | Spec author |
| 6 | **`HI-4`**: `S-02` — cite a test that actually asserts the travel values, or reclassify as `NEW`. Line 2007 is the clearance table. | Spec author |
| 7 | **`HI-5` / `R1`**: add the option-surface test. Expected values are supplied in §7.1/7.4 above; no further research is needed. | Spec author |
| 8 | **`HI-6`**: delete the seven duplicates, or the specification must repeal its own rule 3 and §11 item (it should not). | Spec author |
| 9 | **`HI-7`**: replace the §11 diff check with `git status --porcelain -uall` against an explicit allow-list of the 9 permitted new spec files. | Spec author |
| 10 | **`ME-7`**: add §11 items for (a) `ng build` exit 0 **and** a recorded budget-warning position (875.72 kB / 500 kB and 7.05 kB / 4 kB are already exceeded), and (b) two consecutive full-suite runs. | Spec author |
| 11 | **`ME-5` / `ME-6` / `ME-9`**: add option independence; replace `P-03`'s TBR with the measured tie pair; drop or specify `P-04`; allocate an ID for `KD-6` or defer it explicitly. | Spec author |

### 8.2 Non-blocking but required for precision

- `U-11`/`U-12`/`U-13`: add assertion lists (values in §7.2).
- `D-04`–`D-07`, `A-01`–`A-07`: state whether they were withdrawn (and by which M0-nn) or restore them.
- `ME-1`: fix `U-05.11`'s label and scope.
- `LO-2`, `LO-3`: widen the `KD-5` and `U-05.6` anchors.
- `LO-4`: state that slider `value` is property-bound (no `value` attribute), so assertions must read `.value`.
- `LO-1`: place the reviewed file at the path the review process expects, or record the canonical path in the review instructions.
- `S-03`: reword to acknowledge the existing 3-row clearance table.

### 8.3 Environment / process blockers that remain open (cannot be closed by any specification edit)

- **Real-device checks**: two-finger touch on hardware, foreground-window resize, live right-click over a sash, live `lostpointercapture`. Unchanged from P1.7.1 §6. These stay `DEVICE` and must remain open after M0.
- **`F-2`** (drag-direction sign flip near dead-on) and **`F-6`** (upstream `OrbitControls` `TypeError` with concurrent non-touch pointers) remain documented known issues; M0 must not "fix" them by weakening tests.
- **`F-5`** (bundled `C34`) cannot be addressed in M0 because §2 forbids editing existing specs. It needs a separate authorisation, not a spec edit.
- **Node version**: no `engines` field; measured `v22.23.5`. B-6 stays open as a policy question, but the runtime is now recorded (`v22.23.5`, npm `10.9.9`).

---

## 9. Implementation readiness verdict

**NOT READY — blocked, recoverable in one revision.**

The specification is a competent document whose source archaeology is largely accurate (33/33 sampled component-spec line anchors and all `app.ts`/`app.html` anchors in the `L`, `PTR`, `S`, `RST`, `DIM` and `PRC` series match `475951b` exactly), whose reachability analysis is correct, whose defect taxonomy is well designed, and whose central statistical claim (KD-2) is exactly right. It answers the *what* well.

It fails on *executability* and *self-consistency*:

- One proposed test asserts the opposite of the shipped behaviour and would fail on the baseline it is meant to characterise (CR-1).
- The mandatory verification run has no command, and the file layout it implies cannot run under the only available toolchain without a configuration change the specification forbids (CR-2).
- The requirement that helpers stay out of the "application build" is stated against a `tsconfig` that does not exclude them (HI-1).
- The document contradicts itself about whether the sash divergence is a defect, and its own checklist item would catch the contradiction (HI-2).
- Three `OPT` anchors and the `S-02` travel anchor point at the wrong tests (HI-3, HI-4).
- Seven "NEW" tests duplicate assertions the document's own rule forbids re-testing (HI-6).
- The completion checklist cannot detect the new files M0 produces, cannot notice a build regression that stays inside the already-exceeded budgets, and has no repeated-run gate (HI-7, ME-7).

**On objective 7 — could Antigravity implement this without further architectural decisions? No.** At least six decisions are currently forced on the implementer that the specification should have made: (1) the verification runner and its file layout; (2) whether type-checked-but-unbundled helpers satisfy §7; (3) what `U-11`/`U-12`/`U-13` actually assert; (4) whether `D-04`–`D-07` and `A-01`–`A-07` were withdrawn; (5) whether `S-06` takes the matrix's label or §11's instruction; (6) whether the ten absent audit gaps are in M0 scope at all. Each is a scope decision, not an implementation detail.

**What would make it ready:** the eleven blocking corrections in §8.1, all of which are textual and none of which requires new source archaeology — every expected value they need is in §4, §7 of this review. On completion the matrix would carry ~31 tests instead of 27 — 20 retained or re-scoped, plus 11 covering the ten gaps the specification leaves open — with 8 duplicative or assertion-free items removed, all inside the "no production change / no existing test edit / no configuration change" envelope, and executable on Node 22.23.5 with `node`, `ng test` and `ng build` exactly as configured today.

**Recommendation:** return the specification to its author for one revision addressing §8.1 items 1–11. Do not begin M0 implementation until CR-1, CR-2 and HI-2 are resolved, because those three would produce a deliverable that is either red, unexecutable, or self-contradictory on arrival.

---

## Appendix A — Review limitations

1. **The reviewed document is not at the requested path.** `docs/p2-m0-implementation-spec-rev4.md` does not exist anywhere under the worktree; the revision-4 content is at `../p2-m0-implementation-spec.md` (outside the worktree). I read only that file outside the project root, on the basis that it is the document the request names by content. No other outside-project file was read.
2. **The turn-3 specification is unavailable**, so F03's "missing or inconsistent test IDs" can be assessed only against the revision-4 text, not against the matrix it supersedes. `D-04`–`D-07` and `A-01`–`A-07` are reported as unexplained gaps, not as deliberate removals.
3. **Referenced external documents were not read**: the pricing document (§1 KD-2 "Pricing doc §1 fact 4"), `p2-pricing-engine-architecture.md`, `p2-product-configuration-architecture.md` and `p2-implementation-roadmap.md` live outside the worktree. Where their claims were reproducible (KD-2's count and the `3701 × 2701` domain), I reproduced them independently; where they were not, I say so.
4. **No mutation testing, coverage instrumentation or Playwright run** was performed — all would require configuration changes, which are out of scope.
5. **Real-device behaviour was not exercised** (no touch hardware, no foreground resize, no live context-menu or capture-loss gesture). Nothing in this review claims a DEVICE item is closed.
6. **Probe tests were temporary.** The three DOM/ARIA/pricing probes and the four short-lived helper files used for F07/F08 were deleted; `dist/` was removed; the `node_modules` junction was removed. Evidence logs are preserved under `docs/evidence/`.

**No production source, existing test, dependency or configuration was modified. Claude's specification was not edited. No M0 test was implemented. No report or evidence file was deleted. The stash was not popped or dropped. Nothing was committed or pushed.**
