# P2 Pricing Engine Architecture

**Project:** WindowCraft 3D Configurator
**Branch (requested):** `feature/p2-architecture`
**Baseline (requested):** `933ea26`
**Status:** Architecture proposal. No source code has been changed.
**Companion document:** `p2-product-configuration-architecture.md` (defines `WindowConfiguration`, `ValidatedConfiguration`, `ValidationIssue`, and the catalogue ids used here).

## 0. Labels and warnings

- **[EXISTING]** Verified in the supplied source, with file and symbol cited.
- **[PROPOSED]** Recommended for P2.
- **[ASSUMPTION]** Planning assumption, not verified.
- **[DECISION]** Needs your confirmation.
- **[HYPOTHETICAL]** Any number that is not from the source. These are illustrative values for testing the design. **They are not manufacturer prices, supplier rates, or quotations.** No real supplier rate, cost, or technical specification is used in this document.

---

## 1. Existing implementation

**[EXISTING]** The entire pricing logic is one getter and one template expression:

| Item | Location |
|---|---|
| Formula `this._width() * this._height() * 0.015` | `src/app/app.ts` lines 96–98 (`get estimatedPrice`) |
| Display `{{ estimatedPrice.toFixed(2) }}` | `src/app/app.html` line 217 |
| Explanatory note "Estimate = width × height × 0.015" | `src/app/app.html` lines 219–221 |
| Test asserting the same formula | `src/app/app.spec.ts` line 221 |
| Price panel container and live region | `src/app/app.html` lines 211–222 (`aria-live="polite"`) |

Facts about this implementation that matter for P2:

1. **No unit.** The source does not say whether the result is per m², per window, or something else. The coefficient 0.015 is applied to millimetres squared (`width × height` in mm, per `app.ts` lines 4–9 and the input labels in `app.html`). Interpreting it as a rate per mm² is the only reading the code supports.
2. **No currency.** No currency code, symbol, or locale formatting exists anywhere in the source. The display shows a bare number with two decimals.
3. **Pricing does not depend on frame or glass.** `frameColor` and `glassType` are displayed next to the price (`app.html` line 214) but do not enter the formula. This is verifiable from `estimatedPrice`.
4. **Floating-point rounding.** `toFixed(2)` operates on the binary result of `w × h × 0.015`. An exhaustive check across the full input range (300–4000 × 300–3000 mm, 9,996,401 combinations) found that it rounds some exact half-cent values down. Example: 301 × 301 mm → exact value 1359.015 → displayed `1359.01`; half-up rounding gives `1359.02`. The check was run with Node.js during this review. It is a fact about the current behaviour, not a proposal yet.
5. **Pricing lives in the root component.** `App` owns the signals, the validation, and the price (`app.ts` lines 19–26, 96–98). The 3D component does not price anything.
6. **No persistence or history.** Nothing stores a quote, so there is no quote record to audit.

**Implication.** The P2 engine must reproduce today's displayed value for the default configuration (18000.00 for 1200 × 1000 mm) so that the first P2 milestone changes no customer-visible number. The rounding difference in fact 4 must be an explicit, approved change, not an accident.

---

## 2. Principles

1. **Pure and framework-free.** The pricing engine imports only the domain and catalogue types. It does not import Angular, Three.js, or the DOM. This is what makes it testable with plain Vitest and portable to a server later.
2. **Input is a validated configuration.** Pricing accepts a `ValidatedConfiguration` only (companion document §4.7). It never re-validates UI state and never prices an invalid configuration.
3. **Output is a structured result, not a number.** Every amount has a line, a category, a source, and a rule id, so the breakdown and any future audit come from the same data.
4. **Fail closed.** If a selected option has no price rule in the active price book, the result is `unpriced` with an issue. It is never silently zero. (Today the placeholder formula cannot be wrong in this way because it has no options; P2 introduces options, so this rule is essential.)
5. **Prices are data.** Rates live in a versioned price book. Engine code does not contain rates.
6. **Integers for money.** No binary floating point is used to store or add money. See §6.
7. **A closed set of rule kinds.** Rules are a discriminated union interpreted by the engine. The price book cannot contain code or expressions. This keeps price data auditable and safe to load.
8. **Estimates are labelled as estimates.** A placeholder or draft book must never produce a result labelled as a quotation.

---

## 3. Pricing pipeline

```
ValidatedConfiguration + ProductModelDefinition + Catalogue + PriceBook
        │
        ▼
1. Derive quantity facts      (area, perimeter, counts; pure arithmetic)
        │
        ▼
2. Resolve selected options   (finish, glazing, hardware, accessories → catalogue ids)
        │
        ▼
3. Match price rules          (each selected id and each base/area rule → rule set)
        │  missing rule for a selected id → unpriced result
        ▼
4. Compute raw line amounts   (BigInt micro-units, exact; no rounding yet)
        │
        ▼
5. Round each line            (to currency minor units, rounding policy §6.3)
        │
        ▼
6. Sum and assemble result    (subtotal, optional adjustments, total, breakdown)
```

Every step is a pure function, so each can be tested alone:

```ts
export function deriveQuantities(config: ValidatedConfiguration, model: ProductModelDefinition): QuantityFacts;
export function matchRules(selection: SelectedOptions, book: PriceBook): RuleMatchResult;
export function computeLines(matches: RuleMatchResult, quantities: QuantityFacts): RawLine[];
export function roundLines(lines: RawLine[], currency: CurrencyCode): PriceLine[];
export function priceConfiguration(
  config: ValidatedConfiguration,
  model: ProductModelDefinition,
  catalogue: Catalogue,
  book: PriceBook,
): PricingResult;
```

---

## 4. Pricing components

The engine recognises these components. Each maps to one or more rule kinds (§4.2).

| # | Component | Basis | Rule kind(s) | Example driver (not a rate) |
|---|---|---|---|---|
| 1 | Base | per window, fixed | `base` | one per model |
| 2 | Width and height | area, perimeter, or dimension band | `area`, `perimeter` | `widthMm × heightMm` |
| 3 | Frame material and colour | per window or per area, flat or surcharge | `flat`, `area` | `frameFinishId` |
| 4 | Glass type and specification | per area, optionally per pane count | `area` (with `ref`) | `glazingId` |
| 5 | Hardware | per unit | `perUnit` | handle count per sash |
| 6 | Accessories | per unit or flat | `perUnit`, `flat` | `accessoryIds` |
| 7 | Additional charges | flat, optional | `flat` with category `surcharge` | minimum order charge |
| 8 | Adjustments | flat or percentage, bounded and labelled | `flat` with category `adjustment` | promotional discount (not in P2 scope) |

### 4.1 Width and height pricing options

Three strategies are possible. The source supports only the first.

| Strategy | Formula shape | Source support | Trade-off |
|---|---|---|---|
| Area | `rate × (w × h)` | **Yes**, placeholder formula is area-based | Simple; ignores frame length, so under-prices small large-glass units and over-prices narrow tall ones |
| Perimeter | `rate × 2 × (w + h)` | No | Better for frame and seal costs; does not track glass |
| Dimension band | rate chosen by width band and height band (step table) | No | Matches how many manufacturers quote; needs a table per model |

**[PROPOSED]** Support all three as rule kinds, but use only `area` in P2 M3 to preserve the existing number. **[DECISION P-1]** Which basis the real product uses comes from the manufacturer.

### 4.2 Rule kinds

```ts
export type PriceCategory =
  | 'base' | 'dimension' | 'frame' | 'glazing'
  | 'hardware' | 'accessory' | 'surcharge' | 'adjustment';

export type DecimalString = string;      // e.g. "180.00". Parsed with BigInt. Never Number.

export interface PriceRuleBase {
  readonly id: string;                   // stable, unique within the book
  readonly category: PriceCategory;
  readonly label: string;                // shown in the breakdown
}

export type PriceRule =
  | (PriceRuleBase & {
      readonly kind: 'base';
      readonly amount: DecimalString;
    })
  | (PriceRuleBase & {
      readonly kind: 'area';
      readonly ref?: string;             // catalogue id (glazing, frame finish). Absent = applies to all
      readonly areaBasis: 'overall-dimensions';
      readonly ratePerUnit: DecimalString;
      readonly areaUnit: 'mm2' | 'm2';   // unit the rate is quoted against
    })
  | (PriceRuleBase & {
      readonly kind: 'perimeter';
      readonly ratePerUnit: DecimalString;
      readonly lengthUnit: 'mm' | 'm';
    })
  | (PriceRuleBase & {
      readonly kind: 'flat';
      readonly ref?: string;             // catalogue id, if the charge belongs to an option
      readonly amount: DecimalString;
    })
  | (PriceRuleBase & {
      readonly kind: 'perUnit';
      readonly ref: string;              // catalogue id (hardware or accessory)
      readonly amount: DecimalString;
      readonly countBasis: 'per-sash' | 'per-window';
    });
```

Notes:

- **Closed set.** Adding a kind is a code change, reviewed and tested. Price books cannot introduce new kinds.
- **`areaUnit` is explicit.** The placeholder rate is quoted per mm² (see §8). Writing the unit into the rule prevents the 1000× and 1,000,000× mistakes that come from implicit units.
- **`ref`** links an option to its rule. A selected option with no rule produces `missing-price`.
- **Bands** are deliberately not in P2. They are a likely P3 addition if the manufacturer uses them.

---

## 5. Pricing rules and validation

### 5.1 Configuration preconditions

The engine refuses a configuration that is not validated. The type system enforces this (`ValidatedConfiguration`). A runtime guard is still added at the boundary, because data may arrive through restoration (companion document §6).

### 5.2 Price book validation

Before a price book is used, it is validated. A failed book is never used silently.

| Check | Outcome on failure |
|---|---|
| `id`, `version`, `currency`, `catalogueVersion` present | Reject book |
| `currency` is a three-letter code | Reject book |
| All `DecimalString` values parse and are non-negative (unless kind is `adjustment`) | Reject book |
| Rule ids are unique within the book | Reject book |
| Every `ref` exists in the catalogue `catalogueVersion` | Reject book |
| `catalogueVersion` matches the active catalogue | Reject book (or warn in draft mode) |
| No rule kind outside the closed set | Reject book |
| Every selectable option in the catalogue has a rule, or is explicitly marked `included` | Warning in draft, error in manufacturer status |
| `status: 'placeholder'` | Result is marked as placeholder (§7.3) |

### 5.3 Pricing-time checks

| Condition | Result |
|---|---|
| Configuration invalid | `unpriced`, issue `pricing.configuration-invalid` |
| Selected option has no rule | `unpriced`, issue `pricing.missing-rule` with the option id |
| Rate parses but produces a negative line | `unpriced`, issue `pricing.negative-line` (except adjustments) |
| Total exceeds a configured sanity ceiling | `unpriced`, issue `pricing.ceiling-exceeded`. The ceiling is a configurable safety check, not a business rule. **[DECISION P-2]** |

### 5.4 The unpriced result

An unpriced result shows no total. The UI displays a message such as "This configuration cannot be priced yet" and lists the issues, instead of showing a number or zero. This is the fail-closed rule in practice.

---

## 6. Currency and rounding

### 6.1 Currency

- The price book declares the currency as an ISO 4217 alpha-3 code.
- The placeholder book uses **`XXX`**, the ISO 4217 code for "no currency". This avoids guessing a currency and makes it obvious that the number is not a real price.
- **[DECISION P-3]** The market, currency, and tax treatment are not in the source. Nothing in this document assumes a currency.
- Minor-unit exponent (decimal places) is read from currency metadata or from a table in the currency module. It is not hardcoded to 2, because some currencies use a different number of decimal places.

### 6.2 Arithmetic

- Rates and amounts are parsed from `DecimalString` into integer **micro-units** (10⁻⁶ of the major unit) using `BigInt`.
- Multiplication by quantity facts stays in integers. For example, area in mm² multiplied by a rate in micro-units per mm² is exact.
- Division happens once, at rounding time.
- Money values in results are JavaScript `number`s holding integer minor units, and each is checked with `Number.isSafeInteger`. The totals in this product are far below the safe-integer limit, but the check makes the assumption explicit.
- `DecimalString` in results is for display and for export. JSON export must use strings, because `BigInt` does not serialise to JSON.

### 6.3 Rounding policy

Two policies were considered:

| Policy | Behaviour | Pros | Cons |
|---|---|---|---|
| **A. Round each line, then sum (recommended)** | Each line is rounded half-up to minor units; total is the sum of rounded lines | Breakdown always adds to total; no reconciling difference | Total can differ by a minor unit from a single rounding of the whole sum |
| B. Sum exact values, round total once | Total is rounded once | Matches a single-formula view of the price | Breakdown lines may not add to the displayed total |

**[PROPOSED]** Policy A. **[DECISION P-4]** Confirm.

Rounding mode: **half-up** (ties away from zero). This is the mode used in the tie example below.

### 6.4 The existing display rounds differently

Using current behaviour (`toFixed(2)`) and exact half-up for the same formula:

| Width × height (mm) | Exact value | Current display (`toFixed(2)`) | Half-up (proposed) |
|---|---|---|---|
| 1200 × 1000 | 18000.000 | 18000.00 | 18000.00 |
| 301 × 301 | 1359.015 | **1359.01** | **1359.02** |
| 301 × 303 | 1368.045 | **1368.04** | **1368.05** |

Half-up changes the displayed value by one cent for some tie cases. This is a deliberate choice. It must be approved (P-4) and recorded in release notes, because a customer who saw a number yesterday will see a different one after the change.

**Regression rule.** Milestone M3 must show that every difference between the old display and the new total is a documented tie case. Any other difference fails the milestone.

---

## 7. Pricing breakdown shown to users

### 7.1 Structure

The result already contains everything needed (§8.3). The UI shows:

1. Total, with currency code and the words "Estimate" or "Quotation", depending on book status.
2. Lines grouped by category: base, dimensions, frame, glazing, hardware, accessories, surcharges, adjustments. Zero-amount lines are omitted unless they explain an included item.
3. For each line: label, quantity and unit (for example "1.20 m²"), unit amount, and line amount.
4. A footnote with price book version and status.
5. Issues, if the result is unpriced.

### 7.2 Accessibility

- The total stays in the existing live region (`aria-live="polite"`, `app.html` line 216).
- The breakdown is a real table or description list, not a row of styled spans.
- Currency is shown as text (for example `XXX 18,000.00`), not as a symbol-only glyph, because the currency is not yet known.

### 7.3 Placeholder labelling

Until a manufacturer book is loaded, the UI shows the price with the wording "Placeholder estimate, not a quotation". The label comes from `status` in the price book, not from a hardcoded string. This avoids the risk of a placeholder being mistaken for a quote.

---

## 8. Interfaces and sample data

### 8.1 Interfaces

```ts
// Money and units
export type CurrencyCode = string;          // ISO 4217 alpha-3; 'XXX' = no currency
export type DecimalString = string;         // non-negative decimal, e.g. "180.00"

export type PriceBookStatus = 'placeholder' | 'draft' | 'manufacturer';

export interface PriceSource {
  readonly supplier: string;                // e.g. a manufacturer name from a supplied file
  readonly reference: string;               // price list reference
  readonly issuedOn: string;                // ISO date
}

export interface PriceBook {
  readonly id: string;                      // e.g. 'placeholder-v0'
  readonly version: string;                 // e.g. '0.1.0'
  readonly status: PriceBookStatus;
  readonly currency: CurrencyCode;
  readonly catalogueVersion: string;
  readonly effectiveFrom?: string;          // ISO date; manufacturer books only
  readonly source?: PriceSource;
  readonly rules: readonly PriceRule[];
}

// Quantities derived from a validated configuration
export interface QuantityFacts {
  readonly widthMm: number;
  readonly heightMm: number;
  readonly areaMm2: number;                 // widthMm × heightMm
  readonly perimeterMm: number;             // 2 × (widthMm + heightMm)
  readonly sashCount: number;               // from the model definition
}

// Output
export interface PriceLine {
  readonly ruleId: string;
  readonly category: PriceCategory;
  readonly label: string;
  readonly quantity: DecimalString;         // e.g. "1.20" or "2"
  readonly quantityUnit: string;            // 'm²', 'mm', 'each', 'window'
  readonly unitAmount: DecimalString;
  readonly amount: DecimalString;           // rounded to minor units
  readonly amountMinor: number;             // integer minor units
}

export interface PricedResult {
  readonly status: 'priced';
  readonly currency: CurrencyCode;
  readonly priceBook: { readonly id: string; readonly version: string; readonly status: PriceBookStatus };
  readonly lines: readonly PriceLine[];
  readonly subtotalMinor: number;
  readonly totalMinor: number;
  readonly total: DecimalString;
  readonly notes: readonly string[];
}

export interface UnpricedResult {
  readonly status: 'unpriced';
  readonly issues: readonly ValidationIssue[];  // from the companion document
}

export type PricingResult = PricedResult | UnpricedResult;
```

Consumers must switch on `status`. There is no way to read a total from an unpriced result, which prevents accidental display of zero.

### 8.2 Sample input

A validated configuration (companion document §4.8 shape), default dimensions:

```json
{
  "schemaVersion": 1,
  "productModelId": "sliding-two-sash-v1",
  "dimensionsMm": { "widthMm": 1200, "heightMm": 1000 },
  "frameFinishId": "anthracite",
  "glazingId": "double-glazing",
  "sashes": { "front": { "openRatio": 0 }, "rear": { "openRatio": 0 } },
  "hardwareIds": [],
  "accessoryIds": []
}
```

### 8.3 Sample output with the placeholder book

**[EXISTING]-equivalent.** The book below reproduces the current formula. It is labelled `placeholder-v0` and contains no real rate.

```json
{
  "status": "priced",
  "currency": "XXX",
  "priceBook": { "id": "placeholder-v0", "version": "0.1.0", "status": "placeholder" },
  "lines": [
    {
      "ruleId": "placeholder.area",
      "category": "dimension",
      "label": "Width × height (placeholder rate)",
      "quantity": "1200000",
      "quantityUnit": "mm²",
      "unitAmount": "0.015",
      "amount": "18000.00",
      "amountMinor": 1800000
    }
  ],
  "subtotalMinor": 1800000,
  "totalMinor": 1800000,
  "total": "18000.00",
  "notes": ["Placeholder price book. Not a quotation."]
}
```

Placeholder book rule for the example above:

```ts
const placeholderV0: PriceBook = {
  id: 'placeholder-v0',
  version: '0.1.0',
  status: 'placeholder',
  currency: 'XXX',
  catalogueVersion: 'placeholder',
  rules: [
    {
      id: 'placeholder.area',
      kind: 'area',
      category: 'dimension',
      label: 'Width × height (placeholder rate)',
      areaBasis: 'overall-dimensions',
      areaUnit: 'mm2',
      ratePerUnit: '0.015',
    },
  ],
};
```

### 8.4 Sample output with a HYPOTHETICAL demonstration book

**[HYPOTHETICAL] Every number below is invented to exercise the engine. None is a supplier rate.**

Book `demo-hypothetical-v0`, currency `XXX`. Rules: base 250.00; area 180.00 per m²; glazing `double-glazing` 95.00 per m²; finish `anthracite` flat +25.00; handle per sash 12.50. Configuration: 1200 × 1000 mm, two handles.

```json
{
  "status": "priced",
  "currency": "XXX",
  "priceBook": { "id": "demo-hypothetical-v0", "version": "0.0.1", "status": "draft" },
  "lines": [
    { "ruleId": "demo.base", "category": "base", "label": "Base charge (hypothetical)",
      "quantity": "1", "quantityUnit": "window", "unitAmount": "250.00", "amount": "250.00", "amountMinor": 25000 },
    { "ruleId": "demo.frame-area", "category": "dimension", "label": "Frame area (hypothetical)",
      "quantity": "1.20", "quantityUnit": "m²", "unitAmount": "180.00", "amount": "216.00", "amountMinor": 21600 },
    { "ruleId": "demo.glazing", "category": "glazing", "label": "Double glazing (hypothetical)",
      "quantity": "1.20", "quantityUnit": "m²", "unitAmount": "95.00", "amount": "114.00", "amountMinor": 11400 },
    { "ruleId": "demo.finish.anthracite", "category": "frame", "label": "Anthracite finish (hypothetical)",
      "quantity": "1", "quantityUnit": "window", "unitAmount": "25.00", "amount": "25.00", "amountMinor": 2500 },
    { "ruleId": "demo.handle", "category": "hardware", "label": "Handle (hypothetical)",
      "quantity": "2", "quantityUnit": "each", "unitAmount": "12.50", "amount": "25.00", "amountMinor": 2500 }
  ],
  "subtotalMinor": 63000,
  "totalMinor": 63000,
  "total": "630.00",
  "notes": ["Draft price book with hypothetical values. Not a quotation."]
}
```

Check: 250.00 + 216.00 + 114.00 + 25.00 + 25.00 = 630.00.

The `status: "draft"` label shows the UI wording for drafts, which must still not be presented as a quotation.

### 8.5 Engine signature and example rule matching

```ts
export function priceConfiguration(
  config: ValidatedConfiguration,
  model: ProductModelDefinition,
  catalogue: Catalogue,
  book: PriceBook,
): PricingResult {
  // 1. deriveQuantities
  // 2. collect selections: frameFinishId, glazingId, hardwareIds, accessoryIds
  // 3. for each selection, find rules with matching ref; none found → unpriced(missing-rule)
  // 4. compute micro-unit amounts (BigInt)
  // 5. round per line (half-up)
  // 6. sum and assemble
  throw new Error('specification only');
}
```

---

## 9. Manufacturer-specific pricing tables (future)

No manufacturer data is available. This section defines how such data would be accepted, so the engine does not need to change later.

### 9.1 Requirements

- **Versioned.** Each book has an id, version, catalogue version, currency, and effective date. Quotes record the version used.
- **Attributed.** A `PriceSource` records supplier, reference, and issue date. Unattributed books are rejected above `draft`.
- **Validated.** The validator in §5.2 applies to every book. Books with missing or extra references do not load.
- **Selectable.** A book is chosen by context: region, currency, supplier, or customer. The selection logic is outside the engine. The engine receives one book.
- **Non-destructive.** Loading a new book does not change saved quotes, which record their own book version.

### 9.2 Import options

| Option | Description | Trade-off |
|---|---|---|
| A. Bundled JSON in repo | Books are JSON files compiled into the app | Simple; every price change needs a release |
| B. Loaded JSON file at runtime | User or admin imports a file | Flexible; needs file validation and trust decisions |
| C. Backend service | Books served by an API | Right for many suppliers; premature for P2 (no backend in source) |

**[PROPOSED]** A for P2 (placeholder only), B when the first real book is supplied, C only if justified by multiple suppliers. **[DECISION P-5]**

### 9.3 Governance

- A book with `status: 'manufacturer'` must come with its `source`. The UI wording changes to "Quotation" only then.
- Price changes are reviewed as data changes, with a diff of rule ids and amounts.
- The engine keeps no defaults for missing data. If the supplier leaves an option unpriced, that option is either blocked in the catalogue or the result is unpriced.

---

## 10. Trade-offs

1. **Closed rule kinds versus expressions.** Closed kinds are less flexible but safe to load and easy to audit. Expressions would let a price book become code. Closed kinds chosen.
2. **Area-only versus multiple bases.** Only area is needed to preserve the current number. Adding perimeter and bands now would be speculative. The rule kinds are defined for future use, but only area is wired in P2 M3.
3. **Line rounding versus total rounding.** Line rounding keeps the breakdown honest. It may differ from a single-formula total by a cent. Accepted, pending P-4.
4. **Integer micro-units versus `number` arithmetic.** Micro-units avoid binary floating-point error at a small cost in code complexity. Accepted.
5. **Fail-closed versus showing a partial total.** Fail-closed is safer and avoids customers seeing an incomplete quote. It means the UI must explain unpriced states. Accepted.
6. **Placeholder book in code versus in a file.** The placeholder is in code for P2 M3 so tests need no file loading. Moves to data when real books arrive.

---

## 11. Assumptions, decisions, and missing information

### 11.1 Assumptions

- **A-1** [ASSUMPTION] The current `0.015` coefficient is a placeholder and not a real rate. The brief describes it as "a simple placeholder, not a production pricing engine". The source code itself does not say so; it presents the value as "Estimate = width × height × 0.015" (`app.html` lines 219–221).
- **A-2** [ASSUMPTION] Prices are quoted per window or per area, not per linear metre. No linear pricing is in the source.
- **A-3** [ASSUMPTION] A customer-facing total is required. Internal cost or margin is out of scope.
- **A-4** [ASSUMPTION] Tax is excluded from P2 pricing. No tax rules are in the source.
- **A-5** [ASSUMPTION] Hardware and accessory prices, if any, are per unit.

### 11.2 Decisions requiring your approval

| ID | Decision | Recommendation |
|---|---|---|
| P-1 | Width and height basis for the real product: area, perimeter, or dimension bands | Area for P2 M3 (matches placeholder); add others when the manufacturer confirms |
| P-2 | Sanity ceiling for totals, and who sets it | Configurable safety check; value set by you |
| P-3 | Market, currency, and tax treatment | Use `XXX` until confirmed |
| P-4 | Rounding policy: line-level half-up (recommended) versus total-level | Line-level half-up; approve the one-cent changes in §6.4 |
| P-5 | Price book delivery: bundled JSON, runtime file, or backend | Bundled JSON for P2; revisit with first real book |
| P-6 | Should the placeholder formula be preserved exactly as today, including its current rounding, for P2 M1 and M2? | Preserve exactly until M3; change only at M3 with approval |
| P-7 | Are adjustments (discounts, promotions) in scope? | Not in P2; the rule kind exists, the UI does not |

### 11.3 Missing project information

1. **Real prices.** No supplier price list, cost data, or margin rules are in the source. None are assumed.
2. **Unit of the 0.015 coefficient.** The source does not say whether it is per mm², per m² with unit conversion, or something else. This document reads it as per mm², which is the only reading consistent with `width × height` in millimetres. **Please confirm.** If it is per m², the placeholder value would be 1,000,000 times larger than intended, and the current display would be wrong.
3. **Currency and locale.** Not in the source.
4. **Tax, delivery, installation.** Not in the source.
5. **Price book formats.** No existing format from any supplier.
6. **Test and build results.** Not run; no dependencies installed.
7. **Companion files.** `tsconfig.app.json`, `tsconfig.spec.json`, `package-lock.json` were not supplied, so BigInt target support and lint rules are assumed from `target: ES2022` in `tsconfig.json`.
