# WindowCraft P2 M3 — Pricing Requirements and Research

**Independent requirements analysis for a configurable window pricer**

| Field | Value |
| --- | --- |
| Document | P2 M3 pricing requirements, research and illustrative models |
| Author role | Independent requirements analyst (AEC CPQ / window manufacturing) |
| Date | 6 December 2026 |
| Repository | `windowcraft-ai2` |
| Branch | `feature/p17-qa-review` |
| Baseline commit | `475951b` (verified before and after this work) |
| Working tree effect | One new untracked file: this document. No source, test, dependency, configuration, evidence or stash change. |
| Status | **PROVISIONAL.** Research and requirements only. Not an approved architecture; not an implementation authorisation. |
| Scope boundary | M0, M1 and M3 not implemented. No production code read-modified, no test written, nothing committed or pushed. |

---

## 1. Executive summary

The current price is a placeholder, not a model: `width × height × 0.015` over millimetres. It is algebraically a **flat ₹15,000 per square metre** (₹1,393.55/sq ft) with no other input. It is deterministic and cheap, and it happens to land inside the published Indian market band for a mid-specification window at the default size — which is exactly why it is dangerous: it looks plausible while being structurally unrelated to what a window costs.

Eleven findings drive the requirements:

1. **The placeholder is an area rate, and the business is not an area business.** In a two-panel slider, frame and sash are priced per linear metre and per kilogram, not per square metre. Two configurations with identical 1.20 m² — 1200 × 1000 mm (perimeter 4.40 m) and 4000 × 300 mm (perimeter 8.60 m) — are quoted identically at ₹18,000.00. A perimeter-driven cost base differs by roughly 95% between them (§3.5).
2. **No configuration input affects price.** Frame colour and glass type are displayed next to the estimate but never enter it. An upgrade from 5 mm clear to a 5+12+5 DGU moves a realistic cost by ≈ ₹2,594 on this unit (§9.3) and moves the current quote by ₹0.00.
3. **No commercial layer exists.** No currency code, no GST, no discount, no transport, no installation, no minimum charge, no quote validity, no price-book version. This is not a refinement gap; it is the whole of M3.
4. **Monetary arithmetic is binary floating point rounded by `toFixed(2)`.** This is representation-dependent at half-cent boundaries. Independently reproduced earlier: 1,690,798 of 9,996,401 dimension pairs (16.914%) disagree with exact half-up rounding. Fresh evidence here: `(100.005).toFixed(2)` yields `"100.00"` while exact half-up yields `100.01`.
5. **The correct parts of the current behaviour must be preserved.** Price independence from sash position is right, is tested, and must survive any replacement engine (§3.4).
6. **A component (BOM) model is the only approach that can price this product honestly**, but it cannot be the customer-facing surface on its own: Indian buyers compare ₹/sq ft and expect an itemised quote. The recommended architecture is therefore a **hybrid**: a versioned rate book → BOM cost build-up → commercial rules (waste, margin, discount, minimum) → tax → presentation layer that also exposes an ₹/sq ft equivalent.
7. **Tax and rounding are statutory, not stylistic.** GST is 18% under HSN 7610 (aluminium) and 3925 (uPVC); supply-and-fix is a works contract at 18%. §170 CGST requires tax amounts rounded to the nearest rupee with ≥ 50 paise rounded up. One secondary source claims a September 2025 rate change that conflicts with other sources; the current CBIC schedule must be confirmed before any invoice is produced (§6.1, D-02).
8. **Price books must be effective-dated and immutable once used.** Commercial CPQ practice is unambiguous: quote lines snapshot the price at the moment they are added, and a price change creates a new version rather than overwriting history (Salesforce, SAP, Oracle — §6.4). Without this, no quote can be reproduced and no dispute can be settled.
9. **Reinforcement is not an option in uPVC.** Indian public-works specification requires hot-dip galvanised steel reinforcement to IS 277 (min 120 g/m²), sized for wind load to IS 875 Part 3. Any uPVC cost model that omits it is wrong by construction (§4.3).
10. **Material wastage has an empirically defensible range.** Automated profile cutting achieves ≈ 5% wastage, semi-automated up to 13%; glass cutting optimisation typically ≈ 94%. These are process parameters, not prices, and can be configured per factory (§4.4).
11. **Twenty-two decisions require manufacturer or owner input** before a pricing engine can be specified to the point of implementation (§11). They are not research gaps; they are commercial facts only the business owns.

**Readiness verdict: NOT READY for implementation, READY for architecture selection.** The requirements, the price-book model and the validation matrix are complete enough to agree a design. The numeric content of every price book — rates, margins, discounts, wastage, MOQ, installation and transport bands — must come from the manufacturer (§11). Any figure in this document is either a cited indicative secondary source or an explicitly labelled illustrative parameter. **None is a supplier rate and none is a market quotation.**

---

## 2. Method, evidence classification and research integrity

### 2.1 What was done

- Read the pricing implementation and its tests at `475951b` without modification (`src/app/app.ts`, `src/app/app.html`, `src/app/app.spec.ts`, `src/app/window-preview-3d/*`).
- Read the existing P2 documents for consistency of identifiers and prior findings (`docs/p2-m0-coverage-audit.md`, `docs/p2-m0-specification-independent-review.md`, `../p2-m0-implementation-spec.md` revision 4).
- Recomputed the placeholder's exact behaviour over representative and adversarial dimension pairs.
- Built a full illustrative BOM for the existing two-panel slider and priced it with explicitly labelled inputs.
- Researched public sources for Indian GST classification and rounding law, Indian product standards, aluminium extrusion price formation, window fabrication costing and CPQ price-book practice.
- **No supplier was contacted. No quotation was requested or received. No rate was invented and attributed to anyone.**

### 2.2 Evidence tags used throughout

| Tag | Meaning | How to treat it |
| --- | --- | --- |
| **[V]** | Verified against a primary authority (statute, government portal, standards body, vendor documentation) or reproduced in this repository | Usable as a requirement basis |
| **[S]** | Secondary/indicative public source (commercial rate guide, trade article, blog). Dated, often city-specific, sometimes contradictory | Evidence that a *structure* exists; **not** usable as a rate |
| **[A]** | Assumption made by this analysis | Must be confirmed or replaced by the business |
| **[I]** | Illustrative parameter chosen to demonstrate arithmetic | Never a rate, never a price, never a quotation |

Every rupee figure in §9 is [I] (possibly anchored on an [S] input). The distinction is restated at the point of use.

### 2.3 Limitations of this research

1. **Rate data is weak by nature.** Published Indian window ₹/sq ft figures are marketing ranges from fabricators and content sites, not audited price lists; they span a 5–7× range and are frequently undated in substance. They are used only to answer "is the order of magnitude sane?", never to set a price.
2. **No manufacturer cost sheet was available.** Profile kg/m, hardware set composition, labour minutes, wastage and margin are all business-owned inputs (§11).
3. **GST rate history is contested in secondary sources.** See §6.1 and D-02. This document therefore requires confirmation against the live CBIC schedule rather than asserting a rate.
4. **Standards are cited, not applied.** IS 1948, IS 17953, IS 875 Part 3 and IS 277 are referenced as evidence that certain cost drivers are mandatory. No structural design is performed here.
5. **Currency and locale behaviour was reasoned from specification, not exercised in a browser.** This is a documentation exercise; no UI was run.

---

## 3. Baseline: the placeholder formula

### 3.1 Exact current behaviour [V]

| Item | Evidence |
| --- | --- |
| Computation | `get estimatedPrice(): number { return this._width() * this._height() * 0.015; }` — `src/app/app.ts:104–106` |
| Display | `{{ estimatedPrice.toFixed(2) }}` inside `.quote__number`, `src/app/app.html` (quote aside, `aria-live="polite"`) |
| Explanatory note | "Estimate = width × height × 0.015, recalculated on every change." — `src/app/app.html:229` |
| Inputs | Width 300–4000 mm, height 300–3000 mm, clamped; defaults 1200 × 1000 |
| Inputs ignored | `frameColor`, `glassType`, sash positions, quantity, region, customer, date |
| Currency | None. No symbol, no code, no locale formatting |
| Rounding | Binary double → `toFixed(2)` at display time only |
| Tests | `app.spec.ts` pins `18000.00` (1200 × 1000), `54000.00`, `180000.00`, and formula-derived expectations |

### 3.2 What the coefficient actually means [V]

`w · h · 0.015` with millimetres is dimensionally ₹ per mm². Converting:

- `0.015 ₹/mm²` = **₹15,000 per m²**
- = **₹1,393.55 per sq ft**
- = 1.5% of the numerical area in mm², which is where the "0.015" comes from

The formula is therefore not "a rough guess": it is a **single blended area rate**, applied uniformly to a 0.09 m² window and a 12 m² window, to a 4.40 m perimeter and an 8.60 m perimeter, to clear float and to a double-glazed unit, to uPVC and to aluminium, in every city, forever.

Measured outputs:

| Configuration | Area | Perimeter | Placeholder |
| --- | --- | --- | --- |
| 1200 × 1000 (default) | 1.2000 m² | 4.40 m | ₹18,000.00 |
| 300 × 300 (minimum) | 0.0900 m² | 1.20 m | ₹1,350.00 |
| 4000 × 3000 (maximum) | 12.0000 m² | 14.00 m | ₹1,80,000.00 |
| 1201 × 999 | 1.1998 m² | 4.40 m | ₹17,996.99 |
| 4000 × 300 | 1.2000 m² | 8.60 m | ₹18,000.00 |
| 600 × 2000 | 1.2000 m² | 5.20 m | ₹18,000.00 |

### 3.3 Limitation register

Severity is relative to the pricing engine's purpose (a defensible, reproducible commercial quote), not to the current placeholder's stated intent.

| ID | Limitation | Consequence | Severity |
| --- | --- | --- | --- |
| L-01 | Area-only: no perimeter/linear-metre term | Frame and sash — typically the largest cost blocks — are mispriced whenever aspect ratio departs from the coefficient's implicit assumption | Critical |
| L-02 | Configuration-invariant: colour, glass, hardware, reinforcement absent | Upgrades are given away; downgrades are overcharged; the quote contradicts the product shown in 2D/3D | Critical |
| L-03 | No material system (aluminium vs uPVC vs thermal break) | ~2–7× cost difference between systems collapses to one number | Critical |
| L-04 | No currency code or locale | Unusable outside one implicit market; cannot be audited; no rounding contract | High |
| L-05 | No tax layer (GST/HSN/place of supply) | Not an invoiceable document even in India | High |
| L-06 | No discount or channel model (dealer, project, volume) | Cannot support the actual sales process | High |
| L-07 | No transport, installation, or site-access terms | The delivered price differs materially from the ex-works price | High |
| L-08 | No minimum order / minimum charge | Small orders are quoted below any viable economic floor | High |
| L-09 | No version, effective date, or approval state | No quote can be reproduced or defended after a rate change | Critical |
| L-10 | Binary floating point + `toFixed` | 16.914% of dimension pairs disagree with exact half-up rounding; representation-dependent at half-paise | High |
| L-11 | No cost/margin separation | Cannot answer "what did this order earn?"; no negotiation floor | High |
| L-12 | Ignores wastage, offcuts and stock-length optimisation | Understates material by roughly 5–13% on profile and ~6% on glass | Medium |
| L-13 | Ignores manufacturing labour and complexity (panels, tracks, machining) | Two-panel and three-track units are indistinguishable | Medium |
| L-14 | No quantity handling | No per-unit vs total distinction; no price-break support | Medium |
| L-15 | No validity period / expiry on the number | A quote rendered today remains "true" indefinitely in the UI | Medium |
| L-16 | No disclosure of assumptions to the customer | An unexplained number invites dispute; the note exposes the placeholder formula to the buyer | Medium |
| L-17 | Monotonicity is only accidentally satisfied | Price rises with any dimension, which customers expect, but for the wrong reason (area), and will break under stepped/tiered rules unless specified | Low |
| L-18 | No accessibility/locale formatting contract | "18000.00" is unambiguous but not Indian-grouped ("18,000.00") nor prefixed with ₹ | Low |

### 3.4 Behaviour that is correct and must be preserved [V]

1. **Price is independent of sash position.** Aesthetic/interaction state must not change commercial value. Tested at `app.spec.ts` (sash tests assert `18000.00` after movement) and by the P2 M0 test P-02. Any new engine must keep reopening a slider at ₹0.00 delta.
2. **Price is a pure function of state.** No hidden time, randomness or I/O in the getter. The replacement must remain deterministic given (configuration, price-book version, as-of date).
3. **Price is clamped by the same validation as geometry.** Dimensions entering the price are the validated integers, not raw input text. `"Infinity"`, `""` and out-of-range input already fall back or clamp before pricing.
4. **Display precision is two decimals.** Whatever the internal representation, the customer sees two decimal places; tie-breaking behaviour may change, but only deliberately and with tests.

### 3.5 Why area-only is structurally wrong: the perimeter argument [V arithmetic, A coefficients]

A two-panel slider's material is dominated by linear elements: outer frame perimeter, sash perimeters, interlock, glazing beads, gaskets, reinforcement. Fixed at 1.20 m²:

| Configuration | Perimeter | Perimeter / area | Frame+sash length index | Placeholder |
| --- | --- | --- | --- | --- |
| 1200 × 1000 | 4.40 m | 3.67 m/m² | 1.00 (reference) | ₹18,000.00 |
| 2000 × 600 | 5.20 m | 4.33 m/m² | 1.18 | ₹18,000.00 |
| 4000 × 300 | 8.60 m | 7.17 m/m² | **1.95** | ₹18,000.00 |

If profile cost tracks linear metres — as fabrication software and extruder pricing both assume (§4.2, §6.3) — the 4000 × 300 unit carries roughly **twice** the frame/sash material of the 1200 × 1000 unit at identical area, and the placeholder quotes them the same. The error is systematic, not random: it under-prices slender/wide units and over-prices compact ones, and it grows with the aspect ratio the design tool explicitly permits (300–4000 × 300–3000).

---

## 4. Pricing components for aluminium and uPVC window systems

### 4.1 Component register

"Level" indicates where a component belongs: **BOM** (computed per unit from geometry), **BOOK** (a rate/rule from the price book), or **BOTH** (a book rate applied to a BOM quantity).

| # | Component | Unit of measure | Primary driver | Level | Evidence and notes |
| --- | --- | --- | --- | --- | --- |
| 1 | **Frame profile length** | linear metre (then kg) | outer perimeter + mullions/transoms; profile system mass kg/m | BOTH | Extruded sections are catalogued with kg/m per section; architectural catalogues publish per-section masses (e.g. 0.4–1.1 kg/m for slim residential sections) [S]. Aluminium price is per kg, index-linked [S/V] |
| 2 | **Sash profile length** | linear metre (then kg) | sash perimeter × panel count; overlap per panel | BOTH | Sash mass differs from frame mass per metre; a two-panel slider has two sash perimeters plus interlock |
| 3 | **Glass area and thickness** | m² (priced per sq ft in the trade) | clear opening per pane × pane count; thickness/spec | BOTH | Indian trade quotes per sq ft by thickness: 5 mm clear ≈ ₹44/sq ft; 8 mm toughened ≈ ₹109; 10 mm ≈ ₹165–170; DGU 5+12+5 ≈ ₹285 [S, 2026, city-specific] |
| 4 | **Hardware (general)** | set per unit / per sash | typology (slider, casement, tilt-turn), panel count, weight | BOTH | Estimating practice treats hardware as a block per window; doorwin puts casement hardware at £15–25 and tilt-turn multi-point at £80–130 [S] |
| 5 | **Locks** | piece | number of locking points, typology, security class | BOTH | Multi-point locking is the usual upgrade line; retail replacements ≈ ₹723/lock [S] |
| 6 | **Handles** | piece | per sash; finish | BOTH | Retail replacement ≈ ₹553–595/handle [S] |
| 7 | **Rollers** | pair per sash | sash mass, track type | BOTH | Sliding-specific; retail ≈ ₹808–950/pair [S]. Mass-driven: heavier DGU sashes need better rollers |
| 8 | **Seals and gaskets** | linear metre | glass perimeter + frame perimeter; EPDM/wool pile | BOTH | Consumable; usually a ₹/m line or a % allowance. Must be counted, not assumed |
| 9 | **Reinforcement** | linear metre (then kg) | frame + sash + mullion length in uPVC; wind load | BOTH | **Mandatory in uPVC**: hot-dip galvanised MS to IS 277, min coating 120 g/m², thickness per IS 875 Part 3 [V — CPWD/DCSEM specs, UWDMA guideline] |
| 10 | **Material wastage** | % of material value, or cut-optimiser output | cutting automation level, bar lengths, offcut policy | BOOK | Automated profile cutting ≈ 5% wastage; semi-automated up to 13% [S, UK advisory]; estimating convention 5–8% [S]; optimiser can cut waste from 21% to 2.7% in a test case [S] |
| 11 | **Manufacturing labour** | hours × rate, or ₹/unit by type | panel count, machining, welding, glazing, QC | BOOK | Estimating practice 1.5–3 h fabrication per window [S] |
| 12 | **Installation** | per sq ft, or per opening | floor level, access, scaffolding, making good | BOOK | India: ≈ ₹30–65/sq ft or ₹800–2,200/opening; other sources ₹50–120 and ₹50–150/sq ft [S, indicative] |
| 13 | **Transportation** | % of value, or ₹/km by vehicle and distance | distance, volume, fragility, unloading | BOOK | Truck rates ≈ ₹18–25/km mini-truck to ₹45–55/km container [S]. Estimating convention: transport ≈ 4% of cost [S] |
| 14 | **Discounts** | % or amount, scoped | channel, volume, project, promotion, approval level | BOOK | Must be ordered, capped, auditable, and applied before tax (§8) |
| 15 | **Taxes** | % by HSN and place of supply | GST 18%, CGST/SGST vs IGST | BOOK | §6.1 |
| 16 | **Minimum order charges** | floor amount / minimum area | fixed cost recovery, delivery economics | BOOK | No public Indian figure found; business-owned (D-14) |

Additional components that a production model will need and the placeholder cannot express: **surface finish** (powder coat/anodise/PVDF, priced per m² or as a % uplift), **thermal break** (aluminium systems), **mesh/mosquito net**, **glazing beads and spacers**, **fasteners and packers**, **silicone/sealant**, **corner cleats and joints**, **packaging**, **tooling/die amortisation** (if custom sections), **warranty provision**, **payment-terms financing cost**.

### 4.2 Aluminium-specific observations

- **Price formation is per kilogram, index-linked.** Aluminium is a traded metal: extruders buy billet at the LME price plus a regional/billet premium, then add a conversion charge that depends on section complexity and wall thickness [S: LME is the acknowledged global benchmark [V]]. Quotations commonly carry the LME reference and a validity window of 15–30 days [S]. A window pricer that hard-codes a ₹/kg figure without an as-of date is quoting a stale metal price.
- **Mass per metre is a catalogue property, not a guess.** Systems publish kg/m per section; a BOM needs `section_code → kg_per_m` and `₹/kg as of date`.
- **Finish is a separate, area- or mass-driven line.** Anodising/powder coating/PVDF are priced per kg or per m² and differ by 2–3× [S].
- **Thermal break** (polyamide strip) is a distinct material and labour line; it is the main reason "aluminium" spans ₹400–₹3,800/sq ft [S].

### 4.3 uPVC-specific observations

- **Reinforcement is mandatory, not optional.** Indian public-works specification requires galvanised mild-steel reinforcement inside frame, sash and mullion profiles, conforming to IS 1079/IS 513 and hot-dip galvanised to IS 277 with ≥ 120 g/m² coating, sized so the assembly meets design wind pressure per IS 875 (Part 3), fixed at ≤ 400 mm pitch [V: CPWD and DCSEM specification text]. The UWDMA fabrication guideline says the same [V/S].
- **Profiles are classified by wall thickness and chambering.** IS 17953:2023 is the Indian product standard for uPVC profiles [V: BIS product manual]; EN 12608-1 Class A requires ≥ 2.8 mm visible outer wall, and CPWD specifies 1.70–2.10 mm minimums by series [V/S]. Thicker/multi-chamber profile = more compound per metre = higher ₹/m.
- **Welding, cleaning and corner strength** are process costs driven by perimeter, not area.
- **Whole-window performance standards are still maturing in India.** IS 18649:2024 classifies whole windows by performance; a uPVC-specific product standard was still in draft in 2024 [S]. A quote may need to cite a performance class, which is a price-affecting specification.

### 4.4 Wastage, in numbers that can be configured

| Process | Indicative wastage | Source character |
| --- | --- | --- |
| Profile cutting, fully automated | ≈ 5% | [S] UK government-funded advisory (nibusinessinfo) |
| Profile cutting, semi-automated | up to ≈ 13% | [S] same |
| Estimating convention, profile | 5–8% | [S] trade estimation guidance |
| Overall factory waste (all causes) | > 15% typical | [S] industry strategy paper — includes rework, not only offcuts |
| Glass cutting optimisation yield | ≈ 94% | [S] industry waste-minimisation guide (2000) |
| Cut-planning effect (test case) | 21% (like-sizes) → 2.7% (optimiser) | [S] small published experiment |

**Requirement consequence:** wastage must be a *configured parameter per material class*, optionally replaced by the output of a cut optimiser. It must never be a hidden constant inside a rate, because it differs by factory and by machine.

---

## 5. Pricing approaches compared

### 5.1 The four candidates

| Approach | How it prices | Strengths | Weaknesses | Fit for WindowCraft |
| --- | --- | --- | --- | --- |
| **A. Area-based** | ₹/m² (or ₹/sq ft) × area, possibly by type/glass band | Trivial to explain; matches how Indian retail buyers compare; fast; few data points | Ignores perimeter, hardware, typology; systematically wrong at aspect extremes; invites adverse selection (customers order the shapes that are under-priced) | **Presentation only**, never the cost engine |
| **B. Component-based** | Sum of component prices: frame ₹/m, sash ₹/m, glass ₹/m², hardware ₹/set, labour ₹/unit | Transparent; directly mappable to a cutting list; robust to shape | Needs a full component catalogue; a component price can drift from actual supplier cost unless it is derived from it | **Good intermediate**; the natural first engine if a BOM is too large a step |
| **C. Bill of Materials (BOM)** | Generate quantities from geometry (m, m², kg, pieces), price each with a dated rate, add waste, labour, overhead, margin | Most accurate; auditable; supports make-vs-buy, purchasing and production; the industry norm in fabrication software | Requires a profile/hardware master, kg/m, cut optimisation, labour standards; heavier data governance | **Recommended cost core** |
| **D. Hybrid** | BOM cost build-up → commercial rules → tax → presentation layer (₹/sq ft equivalent, itemised lines) | Accurate *and* explainable; supports negotiation floors and margin analysis; degrades gracefully | Most implementation effort; demands disciplined price-book versioning | **Recommended architecture** |

### 5.2 Evidence that the industry itself is hybrid [S/V]

Fabrication and estimating software is uniformly BOM-based internally and offers area-based output externally:

- Orgadata **LogiKal** estimates from item/supplier data, optimises across bar lengths and pack sizes, and calculates labour times alongside material [S — vendor documentation].
- **Orgadata** estimation settings expose an explicit "cut surcharge percentage" *and* an "optimised wastage" calculation accounting for end deductions, residual lengths and saw-blade kerf [S — vendor help].
- **Stolcad** supports both "material-based pricing … differentiated by colour group" and "pricing constructions based on square meter calculations", with labour as perimeter/area/unit [S — vendor site].
- **WindoorERP** itemises frame, sash, mullion, bead, glass, steel liner, hardware as separate costed groups and adds profile waste and saw kerf to the estimate [S].
- **AlumilCal** builds wastage factors into projects "for accurate pricing for cut and full bars utilization" [S].
- Estimating guidance describes the same four-block formula: profile metreage × cost/m (with 5–8% waste) + glass area × cost/m² + fixed hardware + labour hours × rate + overhead + margin [S].

That is the strongest available evidence for the recommendation: **nobody competent prices a made-to-measure window on area alone, and everybody who prices it properly still *shows* an area figure.**

### 5.3 Recommendation

Adopt **D (hybrid)** with a staged implementation path:

1. **Stage 1 — Component engine.** Frame/sash ₹/m, glass ₹/m², hardware ₹/set, gaskets ₹/m, labour ₹/unit. Uses the same geometry the 3D preview already computes. Delivers most of the accuracy at a fraction of the data burden.
2. **Stage 2 — BOM core.** Introduce profile masters (kg/m, ₹/kg with as-of date), cut-length quantities, waste parameters, finish as a separate line.
3. **Stage 3 — Commercial layer.** Versioned price books, effective dates, regional books, discount rules with caps/approvals, tax profiles, minimum charges, quote snapshots and reproducibility.

The presentation layer (₹/sq ft equivalent, itemised quote PDF) is stable across all three stages and should be specified once, up front.

---

## 6. Indian-market requirements

### 6.1 Tax

| Requirement | Detail | Evidence |
| --- | --- | --- |
| Goods rate | **18% GST** for aluminium doors/windows/frames under **HSN 7610**; uPVC windows/frames under **HSN 3925** (specifically 39252000) | CBIC rate schedule lists 3925 at 9%+9%/18% [V]; 7610 at 18% [S: Cleartax/Credlix mirroring the schedule] |
| Intra-state split | 9% CGST + 9% SGST | [S/V] |
| Inter-state | 18% IGST, determined by **place of supply** | [V] statutory scheme |
| Supply-and-fix | Treated as a **works contract** — supply of services — at **18%** (Notification 11/2017-CT(Rate), S.No. 3(xii)), not as a separate goods + services stack | [V: GST Council works-contract note ("works contracts shall be treated as a supply of services"); S: tax commentary] |
| Rounding | §170 CGST: amounts of tax/interest/penalty/other sums payable and refunds are **rounded to the nearest rupee**; paise ≥ 50 round up, < 50 ignored | [V: CBIC tax repository, §170] |
| Invoice presentation | Practice is to carry taxable value and each tax amount to paise and round only the invoice total, showing a "round off" line; §170 governs amounts payable under the Act, not every invoice line | [S: practitioner commentary — to be confirmed by the company's CA] |

> **Contested point — must be resolved before invoicing (D-02).** One secondary source (March 2026) states that aluminium/uPVC windows moved to 18% on **22 September 2025** under "GST 2.0", implying an earlier 28% rate. Other sources show 7610 at 18% from **15 November 2017** and 3925 at 18% from **1 July 2017**, while a 2017 commentary describes 7610 at 28%. These cannot all be true. This document therefore requires: **read the live CBIC schedule for the actual HSN at quote time; store the rate and its statutory reference in the tax profile; never hard-code 18% in application logic.** The design consequence (effective-dated, referenced tax profiles) is unaffected by which history is correct.

### 6.2 Market structure and channel

| Channel | Pricing shape | Consequence for the engine |
| --- | --- | --- |
| Direct retail (homeowner) | Installed ₹/sq ft, all-inclusive, GST often "extra" | Needs an installed price and a clear incl./excl. GST statement |
| Fabricator/dealer | Ex-works, per unit or per kg + fabrication charge, trade discount | Needs a cost/margin view and channel price book |
| Builder/project | Itemised BOQ lines, negotiated rates, payment terms, retention | Needs quantity price breaks, project discounts, approval workflow |
| Replacement/repair | Per-window minimum, per-visit charges | Needs minimum charge and site-visit line |

### 6.3 How the trade actually compares prices [S]

Published Indian ranges (2026, secondary, indicative only — **not quotations**):

| Segment | Indicative installed range |
| --- | --- |
| uPVC sliding, basic | ₹450–700/sq ft |
| uPVC sliding, standard | ₹650–900/sq ft |
| uPVC double-glazed / premium | ₹900–1,500/sq ft |
| Aluminium sliding | ₹400–2,200/sq ft (wide, system- and finish-dependent) |
| Aluminium system/thermal-break | ₹1,200–3,800/sq ft |

Material-only comparators seen in the same sources: aluminium window section ≈ ₹352/kg (Noida, Aug 2026); uPVC profile ≈ ₹689/sq ft of finished window (Fenesta, inferred); 5 mm clear glass ≈ ₹44/sq ft; 8 mm toughened ≈ ₹109/sq ft; DGU 5+12+5 ≈ ₹285/sq ft.

Two conclusions:

1. **The customer's unit is ₹/sq ft; the manufacturer's unit is ₹/kg and ₹/m.** A hybrid engine must produce both and keep them consistent. Any UI that shows only one will mislead one of the two audiences.
2. **The 5–7× spread is specification, not negotiation.** Frame colour, glass build-up, hardware grade, thermal break and installation conditions explain it. A pricer without those inputs cannot explain its own output.

### 6.4 Regional pricing

Regional variation is real and multi-causal: metro labour and transport premiums (10–15% cited), state tax treatment of works contracts, freight distance, and local competitive intensity. Requirements:

- Price books are **per region/market**, and a region selects exactly one book per currency (§8).
- Region must affect at least: labour rate, installation rate, transport rate/distance band, and optionally the base product rates.
- Region must **not** silently change the currency or the tax HSN.

### 6.5 Quote document requirements

Minimum content for a defensible Indian quote: quote number and version; date of issue and **validity/expiry**; customer and site; seller GSTIN; line items with description, dimensions, specification, HSN, quantity, unit rate, amount; taxable value; discount (shown separately); CGST/SGST or IGST with rate and amount; round-off; grand total; **price-book version and as-of date** (internal reference at minimum); payment terms; warranty; installation/transport scope; exclusions (civil work, scaffolding, power); signature/approval state.

---

## 7. Manufacturer-independent price-book structure

### 7.1 Design principles

1. **Rates are data, not code.** No commercial number in a component, service or template.
2. **Units are explicit.** Every rate carries a unit of measure and a conversion basis (`mm`, `m`, `m²`, `kg`, `piece`, `set`, `hour`, `%`).
3. **Every rate is effective-dated and versioned.** A rate is immutable once published; corrections create a new version.
4. **Books are scoped by market.** One currency per book; region selects the book.
5. **Cost and price are separate.** A book may hold cost rates and pricing rules (margin, discount) independently, so margin is observable.
6. **Rules are declarative and ordered.** Discount/tax/minimum rules have explicit precedence, caps and rounding points.
7. **A quote is a snapshot, not a live view.** Rendering a historical quote must not consult current rates.

### 7.2 Entity model

| Entity | Purpose | Key fields |
| --- | --- | --- |
| `PriceBook` | Container for one market/currency/period | `id`, `version`, `market_code`, `currency`, `effective_from`, `effective_to`, `status` (draft/approved/superseded), `approved_by`, `approved_at`, `supersedes` |
| `RateItem` | A price for a priced thing | `code`, `category` (profile/glass/hardware/labour/transport/install/finish/service), `description`, `uom`, `rate`, `currency`, `min_charge`, `tiers[]`, `tax_class`, `hsn`, `source_ref`, `as_of` |
| `RateTier` | Volume/quantity break | `min_qty`, `max_qty`, `rate` or `uplift_pct` |
| `MaterialMaster` | Physical facts about a component | `code`, `kind`, `kg_per_m` or `kg_per_m2`, `bar_length_mm`, `system`, `finish_group` |
| `SystemDefinition` | A window system (series, typology rules) | `system_code`, `material` (alu/uPVC), `profile_family`, `max_panel_mass`, `hardware_set_code`, `reinforcement_required` |
| `RuleSet` | Commercial rules | `waste_pct` by category, `labour_minutes` by typology/panel count, `margin_pct` by channel, `transport_mode` (pct/km/band), `min_order_value`, `rounding_policy` |
| `DiscountRule` | A discount that can apply | `code`, `scope` (line/order/channel/customer), `type` (pct/amount), `value`, `stack_order`, `max_total_pct`, `requires_approval_above`, `effective_from/to` |
| `TaxProfile` | Tax treatment | `hsn`, `rate`, `cgst`, `sgst`, `igst`, `place_of_supply_rule`, `effective_from`, `statutory_ref` |
| `Region` | Market/geography | `code`, `name`, `default_price_book`, `labour_zone`, `transport_zone`, `currency` |
| `Quote` / `QuoteLine` | Issued commercial document | `quote_no`, `version`, `price_book_id`, `priced_at`, `configuration_hash`, `engine_version`, `lines[]`, `totals`, `tax[]`, `status`, `valid_until` |
| `QuoteSnapshot` | Frozen evaluation record | Serialised resolved inputs, resolved rates, intermediate amounts, rounding decisions, rule trace |

### 7.3 Rate-item field specification

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `code` | string, stable | yes | Never reused across versions |
| `category` | enum | yes | Drives where it can be used |
| `uom` | enum + conversion | yes | `m`, `m2`, `kg`, `pc`, `set`, `hr`, `%`, `lump` |
| `rate` | decimal, currency minor units | yes | Stored as integer paise, not float |
| `currency` | ISO 4217 code | yes | `INR` |
| `tiers` | array | no | Quantity/area breaks; must be non-overlapping and exhaustive above the lowest tier |
| `min_charge` | decimal | no | Per line or per order |
| `waste_policy` | enum / ref | no | `none` / `percent` / `optimiser` |
| `tax_class` | ref `TaxProfile` | yes | Determines HSN and rate |
| `index_link` | object | no | `{index: "LME_AL", priced_on, premium, conversion}` for metals |
| `source_ref` | string | no | Supplier/catalogue reference (not a rate) |
| `as_of` | date | yes | The date the rate was known to be valid |
| `notes` | string | no | Free text for the pricing owner |

### 7.4 Worked example (schema illustration — figures are [I] placeholders)

```jsonc
{
  "priceBook": {
    "id": "IN-ALU-2026-Q4",
    "version": "3",
    "marketCode": "IN-MH-PUNE",
    "currency": "INR",
    "effectiveFrom": "2026-10-01",
    "effectiveTo": "2026-12-31",
    "status": "approved",
    "supersedes": "IN-ALU-2026-Q4@2"
  },
  "rateItems": [
    {
      "code": "ALU-PROF-70-FRAME",
      "category": "profile",
      "uom": "kg",
      "ratePaise": 35200,          // ₹352.00/kg — illustrative input, see §9.2
      "indexLink": { "index": "LME_AL", "pricedOn": "2026-11-15", "premiumIncluded": true },
      "taxClass": "GST18-HSN7610",
      "asOf": "2026-11-15"
    },
    {
      "code": "GLASS-CLEAR-5",
      "category": "glass",
      "uom": "sqft",
      "ratePaise": 4400,
      "taxClass": "GST18-HSN7005",
      "asOf": "2026-08-01"
    },
    {
      "code": "HW-SLIDER-STD-2P",
      "category": "hardware",
      "uom": "set",
      "ratePaise": 190000,
      "minChargePaise": 0,
      "taxClass": "GST18-HSN8302",
      "asOf": "2026-10-01"
    },
    {
      "code": "LABOUR-FAB",
      "category": "labour",
      "uom": "hour",
      "ratePaise": 45000,
      "tiers": [{ "minQty": 1, "ratePaise": 45000 }, { "minQty": 20, "ratePaise": 42000 }],
      "asOf": "2026-10-01"
    },
    {
      "code": "INSTALL-RES",
      "category": "installation",
      "uom": "sqft",
      "ratePaise": 5000,
      "minChargePaise": 80000,
      "asOf": "2026-10-01"
    }
  ],
  "rules": {
    "waste": { "profile": 0.07, "glass": 0.06, "hardware": 0.0 },
    "margin": { "channel": "direct", "pct": 0.18 },
    "transport": { "mode": "percent", "value": 0.04, "minChargePaise": 0 },
    "minimumOrder": { "netValuePaise": 2500000 },
    "rounding": { "internal": "paise", "line": "paise", "invoiceTotal": "rupee-half-up" },
    "discounts": [
      { "code": "TRADE-5", "scope": "order", "type": "pct", "value": 0.05,
        "stackOrder": 10, "requiresApprovalAbove": 0.10 }
    ]
  },
  "taxProfiles": [
    { "code": "GST18-HSN7610", "hsn": "7610", "rate": 0.18,
      "split": { "cgst": 0.09, "sgst": 0.09, "igst": 0.18 },
      "statutoryRef": "CBIC rate schedule (verify current)", "effectiveFrom": "2017-11-15" }
  ]
}
```

### 7.5 Resolution algorithm and precedence

1. Resolve **as-of date** (quote creation date by default; overridable only by an authorised user).
2. Select **market → price book** where `effective_from ≤ as_of ≤ effective_to` and status = approved. Exactly one must match; zero or two is a hard error, never a silent fallback.
3. Select **tax profile** by HSN × place of supply where effective at `as_of`.
4. Compute **BOM quantities** from the validated configuration (geometry only).
5. Price each line: `qty × rate` at the applicable tier, then `+ waste`, then `+ min_charge` if the line falls below it.
6. Sum to **cost**; apply margin rules to produce **net**.
7. Apply discounts in `stackOrder`, respecting caps and approval thresholds; recompute net.
8. Apply **minimum order** at order level.
9. Compute tax per line/group at the statutory rounding point.
10. Round the invoice total per policy; record every rounding delta.
11. Emit **QuoteSnapshot** with `priceBookId`, `engineVersion`, `configurationHash`, rule trace.

---

## 8. Requirements

Identifiers are stable for reference in later M3 specifications. `MUST` = required for a defensible quote; `SHOULD` = required before general availability; `MAY` = optional.

### 8.1 Currency

| ID | Requirement | Level |
| --- | --- | --- |
| CUR-01 | Every monetary amount MUST carry an ISO 4217 currency code (`INR`), stored with the amount — not only on the price book. | MUST |
| CUR-02 | The system MUST support at least one currency initially (`INR`) but MUST NOT assume a symbol or a two-decimal minor unit in code; minor units come from currency metadata (INR = 2). | MUST |
| CUR-03 | Display MUST use the locale's grouping and symbol: ₹ + Indian digit grouping (`₹1,80,000.00`), with an explicit setting for western grouping where required. | SHOULD |
| CUR-04 | No cross-currency arithmetic without an explicit, dated conversion record stored on the quote. | MUST |
| CUR-05 | Currency MUST NOT be inferred from the user's browser locale. | MUST |

### 8.2 Monetary precision

| ID | Requirement | Level |
| --- | --- | --- |
| MON-01 | Money MUST NOT be stored or computed in binary floating point. Use integer minor units (paise) or an exact decimal type. | MUST |
| MON-02 | Quantities MAY be fractional (m, m², kg, hours); their precision MUST be declared per unit (e.g. lengths to 1 mm, masses to 0.001 kg, areas to 0.0001 m²) and rounded before pricing, not after. | MUST |
| MON-03 | Intermediate results MUST retain at least 4 decimal places before the first monetary rounding point; no accumulated drift across lines. | MUST |
| MON-04 | `toFixed`/binary rounding MUST NOT be used for any priced amount. | MUST |
| MON-05 | Every stored amount MUST record the rounding stage at which it was produced. | SHOULD |

### 8.3 Rounding

| ID | Requirement | Level |
| --- | --- | --- |
| RND-01 | Define one explicit policy: internal precision → line rounding → net → tax → invoice total. | MUST |
| RND-02 | Default line rounding: half-up to paise. Alternative (banker's) MUST be a configured policy, not a code accident. | MUST |
| RND-03 | Tax amounts MUST be rounded per §170 CGST (nearest rupee, ≥ 50 paise up) at the point the statute applies. | MUST |
| RND-04 | Rounding deltas MUST be visible (a "round off" line) and stored, so that the printed arithmetic reconciles exactly. | MUST |
| RND-05 | Policy MUST be deterministic and documented with worked examples at every boundary (x.xx5). | MUST |
| RND-06 | Changing rounding policy MUST NOT retroactively alter issued quotes. | MUST |

### 8.4 Price-book versioning and effective dates

| ID | Requirement | Level |
| --- | --- | --- |
| PB-01 | A published price book version MUST be immutable. Corrections create a new version with `supersedes`. | MUST |
| PB-02 | Every rate MUST be effective-dated (`from`/`to`, date granularity at least; time zone explicit). | MUST |
| PB-03 | Resolution at a given as-of date MUST yield exactly one active book per market; ambiguity is an error. | MUST |
| PB-04 | A quote MUST store the price-book id **and** version, plus `priced_at`. | MUST |
| PB-05 | Books MUST support draft → approved → superseded lifecycle with approver identity and timestamp. | MUST |
| PB-06 | Publishing overlapping date ranges for the same market MUST be rejected at write time. | MUST |
| PB-07 | A rate change MUST offer a preview of affected open quotes before approval. | SHOULD |
| PB-08 | Historical books MUST be retained for at least the statutory record period; deletion MUST be prevented. | MUST |

### 8.5 Effective dates and time

| ID | Requirement | Level |
| --- | --- | --- |
| EFF-01 | "As-of" MUST be an explicit input; default = quote creation timestamp in a declared time zone (Asia/Kolkata). | MUST |
| EFF-02 | Boundary behaviour at `effective_from` 00:00 and `effective_to` 23:59:59 MUST be specified and tested both sides. | MUST |
| EFF-03 | A quote MUST carry `valid_until`; expired quotes MUST be re-priced before reissue, with the old version retained. | MUST |
| EFF-04 | Back-dating a quote to obtain an older price MUST require an authorised role and be logged. | SHOULD |
| EFF-05 | Index-linked components (LME) MUST record the index date and value used. | MUST |

### 8.6 Regional pricing

| ID | Requirement | Level |
| --- | --- | --- |
| REG-01 | Region MUST select the price book; it MUST NOT mutate rates at runtime. | MUST |
| REG-02 | Region MUST be able to drive labour, installation, transport and optionally product rates. | MUST |
| REG-03 | Region MUST NOT change currency or HSN silently. | MUST |
| REG-04 | Place of supply MUST be captured separately from region and MUST drive CGST/SGST vs IGST. | MUST |
| REG-05 | A missing regional book MUST fail closed (no quote) rather than fall back to a national default without notice. | SHOULD |

### 8.7 Discounts

| ID | Requirement | Level |
| --- | --- | --- |
| DSC-01 | Discounts MUST be rule-driven, scoped (line / order / channel / customer), typed (percent / amount) and effective-dated. | MUST |
| DSC-02 | Stacking order MUST be explicit; effective discount MUST be computed sequentially (5% then 3% = 7.85%, not 8.00%). | MUST |
| DSC-03 | A maximum total discount MUST be enforced, with approval required above a threshold. | MUST |
| DSC-04 | Discounts MUST be applied to net price **before** tax; tax MUST be computed on the discounted taxable value. | MUST |
| DSC-05 | Every applied discount MUST be recorded on the quote with its rule code and approver. | MUST |
| DSC-06 | A 100% discount MUST still produce a zero-value invoice with correct tax lines (zero), not an error. | MUST |
| DSC-07 | Negative discounts (surcharges) MUST be representable explicitly, not as negative percentages on a discount line. | SHOULD |

### 8.8 Tax

| ID | Requirement | Level |
| --- | --- | --- |
| TAX-01 | Tax MUST be driven by an effective-dated `TaxProfile` keyed by HSN and place of supply; 18% MUST NOT be hard-coded. | MUST |
| TAX-02 | The quote MUST show HSN, taxable value, rate and amount for each tax head. | MUST |
| TAX-03 | GST-inclusive and GST-exclusive display MUST be explicit; a back-calculation from inclusive price MUST use the statutory rate and be labelled as derived. | MUST |
| TAX-04 | Supply-only vs supply-and-fix MUST select the correct treatment (goods vs works contract), with the statutory reference stored. | MUST |
| TAX-05 | Tax MUST be recomputed from the discounted net, never from list price. | MUST |
| TAX-06 | Rounding under §170 MUST be applied at the statutory point and recorded. | MUST |

### 8.9 Quote reproducibility

| ID | Requirement | Level |
| --- | --- | --- |
| REP-01 | Given the same configuration, price-book version, engine version and as-of date, the engine MUST produce byte-identical totals. | MUST |
| REP-02 | A quote MUST store a hash of the normalised configuration and the full resolved rule trace. | MUST |
| REP-03 | Re-rendering an issued quote MUST use the snapshot, never current rates. | MUST |
| REP-04 | The engine MUST expose a diagnostic breakdown (quantities, rates, waste, margin, discounts, tax) sufficient to reproduce the number by hand. | MUST |
| REP-05 | Engine version MUST be recorded; a behavioural change MUST bump it. | MUST |
| REP-06 | Any non-deterministic input (time, FX, index) MUST be captured as a value on the quote. | MUST |

### 8.10 Non-functional

| ID | Requirement | Level |
| --- | --- | --- |
| NFR-01 | A single-unit reprice SHOULD complete in ≤ 50 ms on the client; a 50-line order in ≤ 500 ms. | SHOULD |
| NFR-02 | Pricing MUST be a pure function with no I/O in the calculation path. | MUST |
| NFR-03 | Pricing MUST degrade to "price on request" rather than a wrong number when a required rate is missing. | MUST |
| NFR-04 | All priced values MUST be observable for audit without exposing cost/margin to the customer view. | MUST |

---

## 9. Illustrative quotations for the existing two-panel sliding window

> **Read this first.** Everything in §9 is **[I] illustrative**. The arithmetic is real and reproducible; the rates are either cited **indicative secondary** figures (§6.3) or plainly labelled internal parameters. **These are not supplier rates, not market quotations, and not a price list.** They exist to show the *shape* of a defensible quote and the *magnitude* of what the placeholder ignores.

### 9.1 Current placeholder outputs [V]

| Configuration | Placeholder | Per m² | Per sq ft |
| --- | --- | --- | --- |
| 1200 × 1000 mm (default) | ₹18,000.00 | ₹15,000.00 | ₹1,393.55 |
| 300 × 300 mm | ₹1,350.00 | ₹15,000.00 | ₹1,393.55 |
| 4000 × 3000 mm | ₹1,80,000.00 | ₹15,000.00 | ₹1,393.55 |
| 1201 × 999 mm | ₹17,996.99 | ₹15,000.00 | ₹1,393.55 |
| 4000 × 300 mm | ₹18,000.00 | ₹15,000.00 | ₹1,393.55 |

### 9.2 Illustrative hybrid BOM — 1200 × 1000 mm two-panel aluminium slider

**Geometry assumptions [A]:** outer frame 4.40 m; two sashes at 3.24 m each (6.48 m total); glazing bead 2.92 m; gasket 15.0 m; frame section 1.35 kg/m; sash section 1.10 kg/m; glazed area 1.00 m².

| Line | Quantity | Rate (source class) | Amount |
| --- | --- | --- | --- |
| Frame profile | 5.940 kg | ₹352.00/kg [S: indicative section rate, Noida Aug 2026] | ₹2,090.88 |
| Sash profile | 7.128 kg | ₹352.00/kg [S] | ₹2,509.06 |
| Profile waste @ 7% | — | [I; within the 5–13% process band] | ₹322.00 |
| Glass, 5 mm clear | 10.76 sq ft | ₹44.00/sq ft [S] | ₹473.61 |
| Hardware set (handle, lock, rollers, fasteners) | 1 set | ₹1,900.00 [I] | ₹1,900.00 |
| Glazing bead | 2.92 m | ₹95.00/m [I] | ₹277.40 |
| Gaskets/seals | 15.0 m | ₹60.00/m [I] | ₹900.00 |
| **Material subtotal** | | | **₹8,472.94** |
| Fabrication labour | 1.5 h | ₹450.00/h [I] | ₹675.00 |
| Transport | 4% of material+labour | [S convention] | ₹365.92 |
| Installation | 12.92 sq ft | ₹50.00/sq ft [S: indicative] | ₹645.83 |
| **Cost** | | | **₹10,159.69** |
| Margin | 18% | [I] | ₹1,828.75 |
| **Net (pre-tax)** | | | **₹11,988.44** |
| GST | 18% | [V rate basis] | ₹2,157.92 |
| **Gross** | | | **₹14,146.36** |
| Round off | | | −₹0.36 |
| **Invoice total** | | | **₹14,146** |

Per sq ft gross: **₹1,095.20**. Per m²: **₹11,788.63**. Against the placeholder's ₹18,000.00, the illustrative build-up is **₹3,853.64 lower (27.2%)** — not because the placeholder is "too expensive" in general, but because a single flat coefficient cannot be right for more than one specification at one size. At another configuration it will be too cheap.

### 9.3 Sensitivity the placeholder cannot express [I applied to cited indicative glass rates]

| Glass | Glass line | Δ vs 5 mm clear | Gross (same unit) |
| --- | --- | --- | --- |
| 5 mm clear | ₹473.61 | — | ₹14,146.36 |
| 8 mm toughened | ₹1,173.27 | +₹699.65 | ≈ ₹14,971.95 |
| DGU 5+12+5 | ₹3,067.71 | +₹2,594.10 | ≈ ₹17,207.40 |

The placeholder returns **₹18,000.00 for all three**. Two consequences: (a) upgrading glass is free to the customer and a pure margin loss to the business; (b) the number shown beside a 3D model with "Triple Glazing" selected is commercially unrelated to the product displayed.

### 9.4 Discount and tax behaviour [I]

| Step | Amount |
| --- | --- |
| Net (pre-tax) | ₹11,988.44 |
| Trade discount 5% | −₹599.42 |
| Project discount 3% on the reduced value | −₹341.67 |
| Discounted net | ₹11,047.35 (effective 7.85%, not 8.00%) |
| GST 18% on discounted net | ₹1,988.52 |
| Gross | ₹13,035.87 |

If the two discounts were added (8.00%) the quote would be **₹17.98 lower** than the correct sequential result — small here, material at scale, and a recurring source of reconciliation disputes.

### 9.5 Minimum-order illustration [I]

Two 900 × 900 mm units at the illustrative ₹15,000/m² basis: ₹12,150.00 each, order net ₹24,300.00. Against an illustrative minimum order value of ₹25,000.00, a **₹700.00 minimum-order adjustment** applies. Whether such a floor exists, and at what value, is a business decision (D-14), not a research finding.

### 9.6 What these examples demonstrate

1. A BOM-derived price is **explainable line by line** and **sensitive to specification**, which an area rate cannot be.
2. The commercial layer (waste, transport, installation, margin, discount, tax, minimum) is roughly **half** the final number and is entirely absent today.
3. The same engine can still emit the ₹/sq ft figure customers ask for — the hybrid requirement in one sentence.

---

## 10. Validation scenarios, boundary cases and acceptance criteria

Scenarios are written as Given/When/Then. `V-xx` IDs are stable. **None of these tests is implemented**; this is a specification for M3.

### 10.1 Geometry and quantity

| ID | Scenario | Expected |
| --- | --- | --- |
| V-01 | Price at defaults 1200 × 1000 | Reproduces the agreed reference total for the approved book |
| V-02 | Minimum 300 × 300 | Prices without error; per-m² cost is materially higher than at 1200 × 1000 (perimeter effect visible) |
| V-03 | Maximum 4000 × 3000 | Prices without overflow; per-m² cost lower than at minimum |
| V-04 | 4000 × 300 vs 1200 × 1000 (equal area) | **Different** totals; the slender unit is more expensive |
| V-05 | Width 1201, height 999 | Integer-millimetre geometry used; no float artefacts in line quantities |
| V-06 | Panel count 2 vs 3-track | Sash length, hardware set and labour all change |
| V-07 | Glass area = 0 (unglazed/fixed panel case, if supported) | Glass line is zero, not a negative or NaN |
| V-08 | Quantity 1 vs 20 | Tier breaks apply at the boundary, per-unit and extended amounts both correct |

### 10.2 Numeric boundaries

| ID | Scenario | Expected |
| --- | --- | --- |
| V-09 | `""`, whitespace, `"abc"`, `"Infinity"`, `"NaN"` | Falls back per existing validation; price never NaN/Infinity |
| V-10 | Negative/-0/1e9 input | Clamped by existing rules; no negative price |
| V-11 | Area exactly at a tier boundary | Exactly one tier applies; documented inclusivity convention |
| V-12 | Discount exactly at approval threshold | Approval required at the threshold (≥, not >) |
| V-13 | Discount exactly 100% | Zero-value invoice with zero tax lines |
| V-14 | Discount > 100% or negative | Rejected at rule validation, not at render |
| V-15 | Order exactly equal to minimum order value | No adjustment applied |
| V-16 | Order one paisa below minimum | Adjustment of exactly the difference |

### 10.3 Rounding

| ID | Scenario | Expected |
| --- | --- | --- |
| V-17 | Value ending .xx5 at line rounding | Follows declared policy (half-up default) |
| V-18 | Tax amount ending .50 | Rounds up per §170 |
| V-19 | Tax amount ending .49 | Ignored (rounds down) per §170 |
| V-20 | Sum of lines vs direct total | Reconciles exactly, with rounding deltas recorded |
| V-21 | 10,000 randomised amounts | No drift: `Σ rounded lines − rounded total` is fully explained by recorded deltas |
| V-22 | `(100.005).toFixed(2)` class of value | Engine result equals decimal half-up policy, not JS binary behaviour |

### 10.4 Price book, dates, region

| ID | Scenario | Expected |
| --- | --- | --- |
| V-23 | As-of one second before `effective_from` | Previous book applies |
| V-24 | As-of exactly `effective_from` 00:00 | New book applies |
| V-25 | As-of exactly `effective_to` | Book still applies for the whole final day |
| V-26 | Two approved books overlap a date | Write rejected; no runtime ambiguity |
| V-27 | Missing regional book | Fails closed with "price on request", not a national default |
| V-28 | Quote issued, then rates change | Re-render of the old quote is unchanged; new quote uses new book |
| V-29 | Malicious/erroneous back-dating by unauthorised role | Refused and logged |
| V-30 | Book superseded while a quote is in progress | In-progress quote keeps its pinned version or is re-priced explicitly with notice |

### 10.5 Tax, currency, reproducibility

| ID | Scenario | Expected |
| --- | --- | --- |
| V-31 | Intra-state Maharashtra supply | CGST 9% + SGST 9% |
| V-32 | Inter-state supply | IGST 18% |
| V-33 | Supply-and-fix vs supply-only | Correct treatment selected; reference stored |
| V-34 | GST-inclusive display requested | Back-calculation exact to the paisa, labelled derived |
| V-35 | Tax rate changed in a new book | Old quotes unchanged; new quotes use new rate |
| V-36 | Same inputs, two runs, different machine locale | Byte-identical totals |
| V-37 | Same quote re-rendered 12 months later | Identical snapshot output |
| V-38 | Rule trace replayed by hand from the quote document | Reproduces the total |
| V-39 | Sash moved, reset, dimensions unchanged | **Price delta exactly ₹0.00** (preserves current correct behaviour) |
| V-40 | Required rate missing | "Price on request"; no partial total |

### 10.6 Acceptance criteria

| ID | Criterion |
| --- | --- |
| AC-01 | 100% of §10 scenarios pass, with V-04 and V-39 treated as release-blocking. |
| AC-02 | No monetary value anywhere in the engine or storage is a binary float; verified by type review, not by sampling. |
| AC-03 | Every issued quote can be fully reconstructed from its snapshot alone, without reading current price books. |
| AC-04 | Rounding: exhaustive check over a defined range of paise values and at every .xx5 boundary passes against an independent decimal reference. |
| AC-05 | Determinism: 1,000 randomised configurations produce identical output across two runs and two locales. |
| AC-06 | Tax: every HSN × place-of-supply combination used in production resolves to exactly one profile, with a statutory reference. |
| AC-07 | Performance: p95 single reprice ≤ 50 ms; 50-line order ≤ 500 ms. |
| AC-08 | Changing any rate in a new book leaves all historical quotes byte-identical. |
| AC-09 | Sash interaction (open/close/reset) never changes any monetary value, at any size, in any configuration. |
| AC-10 | The customer-facing quote reconciles: line amounts + discounts + tax + round-off = total, to the paise. |

---

## 11. Decisions requiring manufacturer data or business-owner approval

These are **not** research gaps. They are commercial facts that only the business can supply, and the pricing engine is not specifiable to implementation depth without them.

| ID | Decision | Why it cannot be assumed | Interim default (documented, not approved) |
| --- | --- | --- | --- |
| D-01 | Which material systems to price (uPVC slider only, aluminium slider, both) | Determines the entire master data set | Price only the current two-panel slider family |
| D-02 | **Current GST rate and HSN for each product** (see §6.1 contradiction) | Statutory; a wrong rate is an invoice defect | 18%, pending CA/CBIC confirmation |
| D-03 | Supply-only, supply-and-fix, or both | Changes tax treatment, cost lines and price presentation | Both, selectable |
| D-04 | Profile systems and section kg/m catalogue | Frame/sash cost is mass × rate | None — requires supplier catalogue |
| D-05 | Aluminium ₹/kg basis and index linkage (LME + premium + conversion) | Metal price moves daily; hard-coding is a stale price | Manual as-of rate, no index |
| D-06 | uPVC profile ₹/m or ₹/kg by series | Largest single material line | None |
| D-07 | Glass specification ladder and ₹/sq ft or ₹/m² by thickness/build-up | Drives upgrade revenue | 5 mm clear / 8 mm toughened / DGU |
| D-08 | Hardware sets by typology and grade, with unit rates | Not derivable from geometry | One standard set |
| D-09 | Reinforcement section and ₹/kg (uPVC) | Mandatory, mass-driven | Included in profile rate (opaque — to be split) |
| D-10 | Finishes and uplift policy (powder/anodise/PVDF/woodgrain) | 2–3× material delta | Colour = single uplift % |
| D-11 | Wastage percentages by material and machine | 5–13% profile spread is material | 7% profile, 6% glass |
| D-12 | Labour standards (minutes per unit, per panel, per m²) and shop rate | No public figure is transferable | 1.5 h at ₹450/h |
| D-13 | Margin policy by channel and the minimum acceptable margin | Commercial strategy | 18% flat |
| D-14 | Minimum order value / minimum charge and its basis | Fixed-cost recovery | ₹25,000 order floor |
| D-15 | Discount authority matrix and caps | Governance and fraud control | 5% order + 3% project, approval above 10% |
| D-16 | Transport model (percent, ₹/km, zone bands) and free-delivery radius | Distance and volume dependent | 4% of cost |
| D-17 | Installation scope, rate basis and exclusions | Site conditions vary widely | ₹50/sq ft, civil work excluded |
| D-18 | Quote validity period and re-pricing policy | Commercial risk | 15 days |
| D-19 | Rounding policy at each stage (paise vs rupee, half-up vs banker's) | Must be consistent with accounting | Half-up to paise; §170 on tax |
| D-20 | Regional price books and which components they vary | Competitive and cost reality | One national book |
| D-21 | Approval workflow and roles (who may discount, back-date, publish) | Audit and control | Single approver role |
| D-22 | Record retention period for price books and quotes | Statutory and contractual | 8 years (to be confirmed) |

---

## 12. Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Shipping an area-based rate as if it were a real price | High (it already looks plausible) | High — margin loss on upgrades, adverse selection on shape | Label the placeholder explicitly in UI until M3; never present it as a quotation |
| R-02 | Hard-coding 18% GST or a fixed HSN | Medium | High — invoice defect, penalty exposure | Effective-dated tax profiles (TAX-01) |
| R-03 | Float money surviving into production | Medium | High — irreconcilable quotes | MON-01/04 enforced by type and review, not convention |
| R-04 | Price-book edits overwriting history | High in naive designs | Critical — no reproducibility, disputes unresolvable | Immutable versions, snapshots (PB-01, REP-03) |
| R-05 | Stale metal price in a fixed aluminium rate | High without index linkage | Medium–High — margin swings | `index_link` + as-of date + validity window |
| R-06 | Wastage treated as a hidden constant | Medium | Medium — silent margin erosion | Configurable per material/machine |
| R-07 | Discount stacking errors | Medium | Medium — reconciliation disputes | Explicit stack order and caps (DSC-02) |
| R-08 | Regional books multiplying maintenance burden | Medium | Medium — stale or contradictory prices | Few books, clear ownership, preview of impacted quotes |
| R-09 | Cost/margin exposed to customers | Medium | High — negotiation damage, channel conflict | Separate customer view from internal breakdown (NFR-04) |
| R-10 | Missing rate silently defaulting to a wrong number | Medium | High — misquotes | Fail closed to "price on request" (NFR-03) |
| R-11 | Standards/performance class omitted, quote technically non-compliant | Medium | High — rejection, liability | Capture performance class and standard references on the line |
| R-12 | Over-engineering M3 before the business decisions exist | Medium | Medium — wasted build | Stage 1 (component engine) is defensible with D-04–D-09 only |
| R-13 | Currency/locale assumed from browser | Low | Medium — wrong symbol/grouping | CUR-05 |
| R-14 | Quote validity not enforced | Medium | Medium — honoured stale prices | EFF-03 |

---

## 13. Recommended next steps

1. **Approve the architecture direction** (hybrid; §5.3) or choose an alternative explicitly. Everything below depends on this.
2. **Answer D-02, D-03, D-13, D-14, D-15, D-18, D-19 first** — they are cheap to decide and shape the schema.
3. **Obtain the manufacturer master data** for D-04–D-12 (profile kg/m, glass ladder, hardware sets, labour standards, wastage).
4. **Freeze the placeholder** as-is during M0/M1, with UI copy that says "indicative placeholder — not a quotation" (a copy change, not a pricing change).
5. **Specify presentation separately from calculation**: ₹/sq ft equivalent, itemised lines, incl./excl. GST statement.
6. **Implement Stage 1 (component engine) behind a flag**, with V-04, V-39 and AC-02 as the first acceptance gates.

---

## 14. Readiness verdict

**Requirements: complete for architecture approval.**
**Implementation: NOT READY.**

The current price is a flat ₹15,000/m² that ignores every input the product exposes. Replacing it is not a formula change; it is a data-governance programme with a calculation engine attached. The requirements in §8, the price-book model in §7 and the validation matrix in §10 are sufficient to choose and cost an architecture. The numeric content of the price books is not researchable — it belongs to the manufacturer — and twenty-two decisions (§11) remain open.

Two constraints should be treated as non-negotiable in any accepted design: **money is never a binary float**, and **an issued quote is never re-priced by later rate changes**. Both are cheap to build in now and expensive to retrofit.

---

## Appendix A — Sources

Access date for all: 6 December 2026. Classification: **[V]** primary/authoritative, **[S]** secondary/indicative.

### Tax and statute

| Source | Used for | Class |
| --- | --- | --- |
| CBIC GST Goods & Services Rates schedule (`cbic-gst.gov.in`) | HSN 3925 "Builder's wares of plastics" at 9%+9%/18% | [V] |
| CGST Act §170, CBIC Tax Repository (`taxinformation.cbic.gov.in`) | Rounding of tax to nearest rupee; ≥50 paise up | [V] |
| GST Council, "Works contract services" note (`gstcouncil.gov.in`) | Works contracts treated as supply of services; 18% | [V] |
| Cleartax HSN 7610 / 3925 rate pages | Aluminium structures 18% (15 Nov 2017); uPVC doors/windows 18% (1 Jul 2017) | [S] |
| Credlix HSN 7610/392520 pages | Cross-check of 18% classification | [S] |
| Tax Garden, "GST on Aluminium and UPVC Windows" (Mar 2026) | Claim of 18% from 22 Sep 2025 after a 28% rate; works-contract treatment; TDS §194C | [S] — **contradicts the above; flagged D-02** |
| TaxGuru, "GST on Supply of Aluminum Windows or Doors and installation" (2017) | Historical 28% vs 18% works-contract discussion | [S] |
| ISO 4217 / Adyen currency table | INR minor unit = 2 | [V]/[S] |
| BillBabu, "Round Off in GST Invoice" (Nov 2026) | Invoice practice: paise internally, round total, show round-off | [S] |

### Standards and product requirements

| Source | Used for | Class |
| --- | --- | --- |
| BIS product manual, IS 17953:2023 (`bis.gov.in`) | uPVC profiles for windows and doors — Indian product standard | [V] |
| Gazette of India, June 2024 (`egazette.gov.in`) | IS 1948:2024 supersedes IS 1948:1961 for aluminium framed doors/windows/sliders | [V] |
| CPWD specification (`cpwd.gov.in`) and DCSEM "Specifications for Civil Works 2023" | uPVC reinforcement: IS 1079/IS 513, hot-dip galvanised to IS 277 ≥120 g/m², sized to IS 875 Part 3, fixed ≤400 mm pitch | [V] |
| UWDMA "Guideline for Fabrication of uPVC Windows and Doorsets" (2016) | Reinforcement guidance; BS EN cross-references | [S]/[V] |
| CPRI tender specification (2026) | CPWD uPVC build-up: multi-chamber profile, 1.70–2.10 mm walls, galvanised MS reinforcement, EPDM gasket, SS 304 fasteners | [S] |
| Aparna Enterprises standards guide (May 2026) | IS 18649:2024 whole-window classification; uPVC product standard still draft in 2024 | [S] |

### Metal and material price formation

| Source | Used for | Class |
| --- | --- | --- |
| LME Aluminium page (`lme.com`) | LME Official Price as global benchmark and contract indexation reference | [V] |
| ViaIndigos, "Aluminum Extrusion Cost" (Nov 2026) | Metal = LME + regional/billet premium; conversion charge USD 1.00–3.50/kg by section complexity; quotes carry priced-on date | [S] |
| Shengxin Aluminium, "Aluminum Extrusion Cost Decoded" (Nov 2026) | Index-linked quoting; metal and conversion shown separately | [S] |
| Importivity, aluminium extrusion sourcing (Jun 2026) | LME base + conversion premium USD 0.50–2.00/kg | [S] |
| Richocean, aluminium window cost data (Sep 2026) | Cost shares: profile 32–38%, glazing 18–24%, hardware 12–18%, gaskets 3–5%, labour 8–12% | [S] |
| Banco Aluminium architectural catalogue | Published kg/m per section (0.4–1.1 kg/m range) | [S] |
| InfraLens Noida rate page (Aug 2026) | Aluminium window section ₹352/kg; 5 mm glass ₹44/sq ft; 8 mm toughened ₹109/sq ft; DGU 5+12+5 ₹285/sq ft | [S] |

### Glass

| Source | Used for | Class |
| --- | --- | --- |
| Chandralakshmi Glass price lists (2026) | Laminated 9.52 mm ₹285–295/sq ft; 10 mm toughened ₹165–170/sq ft; 10 mm ≈25 kg/m² | [S] |
| Glassy India price guide (2026) | Toughened glass ₹70–350/sq ft by thickness/finish | [S] |
| HomeRun / Infralens | 5 mm clear ≈₹39–44/sq ft; 12 mm toughened ≈₹156/sq ft | [S] |
| IndiaMART listings | Wide DGU range (₹190–840/sq ft) — evidence of spread, not a rate | [S] |

### Window costing practice, wastage, CPQ

| Source | Used for | Class |
| --- | --- | --- |
| Orgadata LogiKal — standard estimation, wastage, profits (vendor docs) | Cut surcharge %, optimised wastage (end deductions, residual lengths, saw kerf), profit on material/wastage | [S]/[V] |
| Stolcad Light / Professional (vendor site) | Material-based *and* m²-based pricing; labour by perimeter/area/unit; discounts by group | [S] |
| WindoorERP design & estimation | Costed groups for frame/sash/mullion/bead/glass/steel liner/hardware; waste and kerf added | [S] |
| AlumilCal (Alumil) | Wastage factors for cut and full-bar utilisation | [S] |
| Doorwin, "Window Estimation Formula" | Profile m × cost/m (+5–8% waste) + glass m² × cost/m² + hardware + labour + overhead + margin; 1.5–3 h fabrication | [S] |
| nibusinessinfo (UK), window supply waste guidance | Automated cutting ≈5% waste; semi-automated up to 13% | [S] |
| Tangram / GG-263 waste minimisation (2000) | Glass cutting optimisation typically ≈94% yield | [S] |
| MP Drafting cut-optimisation experiment | 21% waste (like-sizes) → 2.7% (optimiser) | [S] |
| SAP CPQ Help — "Price Code in Pricing Calculations" | Price-book entries unique per part+price code unless effective-dated (Valid From/Until) | [V] |
| Salesforce Help / Trailhead — CPQ price books, contracted pricing | Quote line captures a price "snapshot in time"; create a new price book rather than overwrite to retain original pricing | [V] |
| Oracle Advanced Pricing User's Guide | Current/past/future effective dates; delta price books | [V] |
| CPQ Guide, "Price Versioning and Effective Dates" (Nov 2026) | Reproducibility: preserve configuration ↔ BOM ↔ cost/price version ↔ quote | [S] |

### Market rate ranges (India, 2026) — indicative only

| Source | Used for | Class |
| --- | --- | --- |
| FenstraWorks uPVC price-per-sq-ft guide (Nov 2026) | ₹450–1,300/sq ft bands; worked cost stack including 4% transport | [S] |
| Aparna Venster (Nov 2026) | ₹800–1,500/sq ft installed; supply-only ₹250–700 | [S] |
| IndiFrame (Nov 2026) | ₹450–1,500/sq ft by type; installation ₹50–150/sq ft | [S] |
| Studio Matrx aluminium/uPVC guides (Jun 2026) | Aluminium ₹350–3,000/sq ft; installation ₹30–65/sq ft or ₹800–2,200/opening; GST 18% extra | [S] |
| Dortec (Sep 2026) | Aluminium ₹400–3,800/sq ft; installation ₹50–120/sq ft | [S] |
| Comaron (Aug 2026) | Material-only vs installed split; city variance | [S] |
| AssureShift / LoadUp | Truck ₹18–25/km mini-truck to ₹45–55/km container | [S] |
| Fabrockers service price list | Handle ≈₹553–595, lock ≈₹723, roller pair ≈₹808–950 (retail repair) | [S] |

---

## Appendix B — Assumptions register

| ID | Assumption | Where used | How to validate |
| --- | --- | --- | --- |
| A-01 | Two-panel slider geometry: outer frame 4.40 m, sash 6.48 m, bead 2.92 m, gasket 15.0 m at 1200 × 1000 mm | §9.2 | Confirm against the actual 3D component geometry and supplier cutting list |
| A-02 | Frame 1.35 kg/m, sash 1.10 kg/m | §9.2 | Replace with catalogue kg/m (D-04) |
| A-03 | Hardware set ₹1,900; bead ₹95/m; gasket ₹60/m | §9.2 | Replace with supplier data (D-08) |
| A-04 | Fabrication 1.5 h at ₹450/h | §9.2 | Time study / payroll (D-12) |
| A-05 | 7% profile waste, 6% glass waste | §9.2 | Factory measurement / optimiser output (D-11) |
| A-06 | 18% margin, 4% transport, ₹50/sq ft installation | §9.2 | Business policy (D-13, D-16, D-17) |
| A-07 | ₹25,000 minimum order value | §9.5 | Business policy (D-14) |
| A-08 | 18% GST applies to both HSN 7610 and 3925 today | §6.1, §9 | **Confirm against live CBIC schedule (D-02)** |
| A-09 | Quote validity 15 days | §8.5, D-18 | Business policy |
| A-10 | Prices are ex-works unless installation is selected | §9 | Business policy |

---

*End of document. Research and requirements only: no production code, tests, dependencies, configuration, evidence or stash were modified; nothing was committed or pushed. All recommendations remain provisional until the pricing architecture is formally approved.*
