# Prescription Adaptation and Renewal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two flows — `/renew` and `/adapt` — that guide a pharmacist through renewing or adapting an existing prescription per OCP's guideline, check the College's hard limits, and produce a new prescription PDF and a prescriber notification PDF.

**Architecture:** One parallel clinical workflow beside `/assess` and `/medscheck`: client-side wizard, in-memory state, no persistence. The College's hard limits are pure functions in one module; the generate-time gate composes them. PDFs are `@react-pdf/renderer` house-style documents. Each generation writes one non-PHI audit event.

**Tech Stack:** Next.js 16.2.6, React 19, existing `src/components/ui/*`, `@react-pdf/renderer`, vitest.

**Spec:** `docs/superpowers/specs/2026-11-29-adaptation-renewal-design.md`

## Global Constraints

- Work from `cdst-app/`. Branch: `specs/adaptation-renewal`.
- Allergy, medication and pregnancy/lactation fields live in `AdaptationData` only — never in `PatientInfo` (workspace `AGENTS.md`; same pattern as MedsCheck).
- No persistence: state lives in memory, nothing is stored, recalled or logged except the one audit event; no patient identifier in file names or URLs.
- Both PDFs carry the PMS-boundary disclaimer (workspace rule: "every PDF the app generates carries a PMS-boundary disclaimer").
- The drug name is never editable after step 1: therapeutic substitution must be structurally impossible.
- The route element is disabled when `isControlledSubstance` is true; a controlled-substance renewal is blocked when `dateReceived` is more than 2 years before today; renewal days supply is capped at 365.
- Audit event metadata: flat key-value strings only, max 1 KB, no patient data; the server action rejects unexpected input shapes.
- Gates before the last commit: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` — the suite passes with zero failures.

## Review Focus

1. Boundary values on the College's limits: exactly 365 days passes, 366 fails; a CS prescription received exactly 2 years ago passes, one day more fails; renewal quantity exactly equal to the original total warns nothing, one more warns. Pinned in Task 1.
2. A drug name or rationale containing `&`, `<` or quotes must render on the PDFs as typed. Pinned in Task 3.
3. An adaptation where no element changed must be rejected with a field name, not pass silently. Pinned in Task 2.
4. Leaving `/adapt` mid-review must leave nothing behind: no storage writes, no console output containing values. Pinned in Task 5.
5. A profile missing the pharmacist's College number must block generate naming that field, not produce a non-compliant prescription. Pinned in Task 2.

---

### Task 1: Types and the College's hard limits

**Files:**
- Modify: `src/types/index.ts`
- Create: `src/lib/adaptation/rules.ts`
- Test: `src/__tests__/adaptation-rules.test.ts`

**Interfaces:**
- Produces in `src/types/index.ts`:
  - `type AdaptationServiceType = "renewal" | "adaptation"`
  - `type AdaptationRxSource = "in_hand" | "pharmacy_copy" | "verbal_confirmation" | "medical_record"`
  - `type AdaptationChangeElement = "dose" | "dosageForm" | "regimen" | "route"`
  - `interface AdaptationOriginalRx { drugName: string; strength: string; dosageForm: string; dose: string; frequency: string; route: string; prescriberName: string; prescriberContact: string; dateWritten: string; dateReceived: string; originalQuantity: number; refills: number; isControlledSubstance: boolean; source: AdaptationRxSource }`
  - `interface AdaptationPatient { name: string; address: string; city: string; province: string; postalCode: string; conditions: string; allergies: string; currentMedications: string; pregnancy: "yes" | "no" | "unknown" | "n/a"; lactation: "yes" | "no" | "unknown" | "n/a"; trigger: string }`
  - `interface AdaptationChange { element: AdaptationChangeElement; from: string; to: string }`
  - `interface AdaptationDecision { serviceType: AdaptationServiceType; quantity: number | null; daysSupply: number | null; refills: number | null; changes: AdaptationChange[]; newDirections: string; continuityRationale: string; changeRationale: string; guidelinesConsulted: string; labsConsidered: string; monitoringPlan: string; consentConfirmed: boolean }`
  - `interface AdaptationNotification { prescriberName: string; prescriberContact: string; pcpName: string; pcpContact: string; method: "fax" | "hand" | "other"; patientAdvised: boolean }`
  - `interface AdaptationData { original: AdaptationOriginalRx; patient: AdaptationPatient; decision: AdaptationDecision; notification: AdaptationNotification; pharmacistName: string; pharmacistLicense: string; pharmacy: { name: string; address: string; phone: string; fax: string } }`
- Produces in `src/lib/adaptation/rules.ts`:
  - `const RENEWAL_MAX_DAYS_SUPPLY = 365`, `const CS_RENEWAL_WINDOW_DAYS = 730`
  - `renewalDaysSupplyError(daysSupply: number): string | null` — a message when `daysSupply` is not between 1 and 365 inclusive
  - `renewalQuantityWarning(quantity: number, originalTotal: number): string | null` — a warning string when `quantity > originalTotal` (original quantity including authorized refills), null otherwise
  - `csRenewalBlocked(dateReceived: string, today: string): boolean` — true when `dateReceived` is more than `CS_RENEWAL_WINDOW_DAYS` days before `today`; both `YYYY-MM-DD`
  - `adaptationHasChange(changes: AdaptationChange[]): boolean` — true when at least one change has a non-empty `to` that differs from `from`
- Consumes: nothing.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest"
import { adaptationHasChange, csRenewalBlocked, renewalDaysSupplyError, renewalQuantityWarning } from "@/lib/adaptation/rules"

const change = (element: AdaptationChangeElement, from: string, to: string) => ({ element, from, to })

describe("renewalDaysSupplyError", () => {
  it("allows exactly 365 days and rejects 366", () => {
    expect(renewalDaysSupplyError(365)).toBeNull()
    expect(renewalDaysSupplyError(366)).toMatch(/12-month/)
  })
  it("rejects zero and negative", () => {
    expect(renewalDaysSupplyError(0)).not.toBeNull()
    expect(renewalDaysSupplyError(-1)).not.toBeNull()
  })
})

describe("renewalQuantityWarning", () => {
  it("is silent when the quantity equals the original total and warns one above", () => {
    expect(renewalQuantityWarning(90, 90)).toBeNull()
    expect(renewalQuantityWarning(91, 90)).toMatch(/original/)
  })
})

describe("csRenewalBlocked", () => {
  it("allows exactly 2 years and blocks one day more", () => {
    expect(csRenewalBlocked("2024-11-29", "2026-11-29")).toBe(false)
    expect(csRenewalBlocked("2024-11-28", "2026-11-29")).toBe(true)
  })
  it("blocks an unparseable date", () => {
    expect(csRenewalBlocked("", "2026-11-29")).toBe(true)
  })
})

describe("adaptationHasChange", () => {
  it("requires at least one real change", () => {
    expect(adaptationHasChange([])).toBe(false)
    expect(adaptationHasChange([change("dose", "10mg", "")])).toBe(false)
    expect(adaptationHasChange([change("dose", "10mg", "10mg")])).toBe(false)
    expect(adaptationHasChange([change("route", "oral", "topical")])).toBe(true)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/adaptation-rules.test.ts`
Expected: FAIL, cannot resolve `@/lib/adaptation/rules`.

- [ ] **Step 3: Implement the types and `rules.ts`**

Types appended to `src/types/index.ts` under a `// --- Prescription adaptation and renewal` banner (the MedsCheck section shows the pattern). `csRenewalBlocked` parses `YYYY-MM-DD` with `new Date(y, m - 1, d)` (local, no timezone surprises) and compares day counts.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/adaptation-rules.test.ts`
Expected: 8 passed.

- [ ] **Step 5: Commit**

```bash
git add src/types/index.ts src/lib/adaptation/rules.ts src/__tests__/adaptation-rules.test.ts
git commit -m "feat(adaptation): AdaptationData types and the College's hard limits"
```

---

### Task 2: The generate-time gate

**Files:**
- Create: `src/lib/adaptation/validate.ts`, `src/lib/adaptation/fixtures.ts`
- Test: `src/__tests__/adaptation-validate.test.ts`

**Interfaces:**
- Consumes: every type from Task 1; `createEmptyAdaptation` from `fixtures.ts`.
- Produces:
  - `interface AdaptationValidationIssue { field: string; message: string }`
  - `validateAdaptation(data: AdaptationData): AdaptationValidationIssue[]` — returns every failure, not the first
  - `eligibilityNote(data: AdaptationData): string | null` — the step-1 expectation text when it should be shown, null otherwise
  - In `fixtures.ts`: `createEmptyAdaptation(input: { pharmacistName: string; pharmacistLicense: string; pharmacy: PharmacyDefaults | null; today: string }): AdaptationData` (every clinical field empty, `consentConfirmed` and `patientAdvised` false, `quantity`/`daysSupply`/`refills` null, `changes: []`) and `fullAdaptationData(): AdaptationData` (a complete renewal fixture) and `fullAdaptationChange(): AdaptationData` (a complete adaptation fixture with one route change and `isControlledSubstance: false`)

Blocking conditions, each with its field name (`original.drugName`, `original.prescriberName`, `original.prescriberContact`, `original.dateWritten`, `original.source`, `patient.name`, `patient.address`, `decision.quantity`, `decision.daysSupply`, `decision.continuityRationale`, `decision.newDirections`, `decision.changeRationale`, `decision.monitoringPlan`, `decision.consentConfirmed`, `notification.prescriberName`, `notification.prescriberContact`, `notification.patientAdvised`, `pharmacistLicense`):

- Original prescription: drug name, prescriber name, one contact, date written, source selected.
- Patient: name and address.
- Renewal only: quantity and days supply within limits (`renewalDaysSupplyError`); continuity rationale; CS 2-year window via `csRenewalBlocked(dateReceived, today)` with message naming the 2-year rule.
- Adaptation only: `adaptationHasChange` true (message: "Change at least one element of the prescription"); new directions; change rationale; monitoring plan; route change rejected for CS with its own message.
- Both: consent confirmed; patient advised; pharmacist licence present; notification prescriber name and one contact.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest"
import { validateAdaptation } from "@/lib/adaptation/validate"
import { createEmptyAdaptation, fullAdaptationChange, fullAdaptationData } from "@/lib/adaptation/fixtures"

const fields = (data: AdaptationData) => validateAdaptation(data).map((i) => i.field)

describe("validateAdaptation", () => {
  it("passes a complete renewal and a complete adaptation", () => {
    expect(validateAdaptation(fullAdaptationData())).toEqual([])
    expect(validateAdaptation(fullAdaptationChange())).toEqual([])
  })
  it("names every missing field at once on an empty renewal", () => {
    const data = createEmptyAdaptation({ pharmacistName: "", pharmacistLicense: "", pharmacy: null, today: "2026-11-29" })
    data.decision.serviceType = "renewal"
    expect(fields(data)).toContain("original.drugName")
    expect(fields(data)).toContain("decision.quantity")
    expect(fields(data)).toContain("decision.daysSupply")
    expect(fields(data)).toContain("decision.consentConfirmed")
    expect(fields(data)).toContain("notification.patientAdvised")
    expect(fields(data)).toContain("pharmacistLicense")
  })
  it("blocks an adaptation that changes nothing", () => {
    const data = fullAdaptationChange()
    data.decision.changes = []
    expect(validateAdaptation(data).map((i) => i.field)).toContain("decision.changes")
  })
  it("blocks a controlled-substance route change with its own message", () => {
    const data = fullAdaptationChange()
    data.original.isControlledSubstance = true
    data.decision.changes = [{ element: "route", from: "oral", to: "sublingual" }]
    const issues = validateAdaptation(data)
    expect(issues.map((i) => i.field)).toContain("decision.changes")
    expect(issues.find((i) => i.field === "decision.changes")!.message).toMatch(/route/i)
  })
  it("blocks a controlled-substance renewal outside the 2-year window", () => {
    const data = fullAdaptationData()
    data.original.isControlledSubstance = true
    data.original.dateReceived = "2024-01-01"
    expect(validateAdaptation(data).map((i) => i.field)).toContain("original.dateReceived")
  })
  it("checks the 2-year window against today, not the fixture date", () => {
    const data = fullAdaptationData()
    data.original.isControlledSubstance = true
    data.original.dateReceived = new Date(Date.now() - 3 * 365.25 * 86400e3).toISOString().slice(0, 10)
    expect(validateAdaptation(data).map((i) => i.field)).toContain("original.dateReceived")
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/adaptation-validate.test.ts`
Expected: FAIL, cannot resolve the modules.

- [ ] **Step 3: Implement `validate.ts` and `fixtures.ts`**

`validateAdaptation` composes the Task 1 rules; `eligibilityNote` returns the guideline's professional-judgement expectation for display above step 1. Fixtures follow the MedsCheck fixtures file's shape (`fullMedsCheckData`); `fullAdaptationData` uses today-relative dates so the CS window test never goes stale.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/adaptation-validate.test.ts`
Expected: all passed.

- [ ] **Step 5: Commit**

```bash
git add src/lib/adaptation/validate.ts src/lib/adaptation/fixtures.ts src/__tests__/adaptation-validate.test.ts
git commit -m "feat(adaptation): generate-time validation gate"
```

---

### Task 3: Prescription PDF

**Files:**
- Create: `src/components/adaptation/adaptation-prescription-pdf.tsx`
- Test: `src/__tests__/adaptation-prescription-pdf.test.tsx`

**Interfaces:**
- Consumes: `AdaptationData`, the shared style helpers of `src/components/combined-pdf.tsx` (import its style objects or copy the small style block — follow what `vaccination-record-pdf.tsx` does, which stands alone).
- Produces: `<AdaptationPrescriptionPdf data={AdaptationData} />`, a `@react-pdf/renderer` `<Document>`.

Required content, each asserted in the test: the heading `Adapted Prescription` or `Renewed Prescription` matching `decision.serviceType`; patient name and address; `original.drugName`, strength, dosage form, quantity and days supply (renewal) or the change table (adaptation, one line per change: `route: oral → sublingual`); `decision.newDirections`; refills when authorized; date issued; `pharmacistName`, pharmacy name and address, phone, and `pharmacistLicense` with the label `OCP Registration Number`; the original prescriber's name and the original prescription date; the PMS-boundary disclaimer; and an empty signature line labelled for the pharmacist's pen signature.

- [ ] **Step 1: Write the failing test**

Follow the render-to-string pattern in `src/__tests__/combined-pdf-txid.test.tsx` (jsdom render of the document component, assertions on extracted text). Assert: heading text per service type; every content item above for `fullAdaptationData()` and for `fullAdaptationChange()`; and that a drug name containing `&` and quotes renders as typed (`data.original.drugName = 'CO-AMOXICLAV "875"'`).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/adaptation-prescription-pdf.test.tsx`
Expected: FAIL, cannot resolve the component.

- [ ] **Step 3: Implement the PDF component**

Standalone `<Document>` in the vaccination-record style (its own style block, no import from `combined-pdf.tsx`), so neither document's layout couples to the other. Reuse the PDF helper patterns (`View`, `Text`, `StyleSheet`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/adaptation-prescription-pdf.test.tsx`
Expected: all passed.

- [ ] **Step 5: Commit**

```bash
git add src/components/adaptation/adaptation-prescription-pdf.tsx src/__tests__/adaptation-prescription-pdf.test.tsx
git commit -m "feat(adaptation): adapted/renewed prescription PDF"
```

---

### Task 4: Prescriber notification PDF

**Files:**
- Create: `src/components/adaptation/adaptation-notification-pdf.tsx`
- Test: `src/__tests__/adaptation-notification-pdf.test.tsx`

**Interfaces:**
- Consumes: `AdaptationData`; `sha256Hex` from `src/lib/medscheck/fingerprint.ts` (reused, not duplicated).
- Produces: `<AdaptationNotificationPdf data={AdaptationData} />`.

Required content: addressed to `notification.prescriberName` and contact (and a second copy block for the PCP only when `pcpName` is non-empty — one test asserts the copy is absent when empty); patient name; the original prescription line; what was done (renewed quantity + days supply, or the change table); rationale (continuity rationale or change rationale, plus guidelines consulted and labs considered when non-empty); the monitoring plan; the date; a line stating the delivery method chosen; the PMS-boundary disclaimer; no response implied.

- [ ] **Step 1: Write the failing test** — same pattern as Task 3; assert the PCP copy appears when `pcpName` is set and does not appear when empty.
- [ ] **Step 2: Run test to verify it fails** — `npx vitest run src/__tests__/adaptation-notification-pdf.test.tsx`, FAIL cannot resolve.
- [ ] **Step 3: Implement** the notification component in the same style.
- [ ] **Step 4: Run test to verify it passes** — all passed.
- [ ] **Step 5: Commit**

```bash
git add src/components/adaptation/adaptation-notification-pdf.tsx src/__tests__/adaptation-notification-pdf.test.tsx
git commit -m "feat(adaptation): prescriber notification PDF"
```

---

### Task 5: Wizards, routes, and dashboard tiles

**Files:**
- Create: `src/app/renew/page.tsx`, `src/app/adapt/page.tsx`, `src/components/adaptation-entry.tsx`, `src/components/adaptation/renewal-wizard.tsx`, `src/components/adaptation/adaptation-wizard.tsx`, `src/components/adaptation/step-original.tsx`, `step-patient.tsx`, `step-controlled.tsx`, `step-renewal.tsx`, `step-adaptation.tsx`, `step-notify.tsx`, `fields.tsx`
- Modify: `src/app/page.tsx`, `src/lib/audit-view.ts`
- Test: `src/__tests__/adaptation-wizard.test.tsx`, `src/__tests__/adaptation-step-decision.test.tsx`

**Interfaces:**
- Consumes: Tasks 1–4; `loadPharmacyContext`-style pharmacy loading copied from `src/app/assess/[ailment]/page.tsx`; the MedsCheck wizard's step indicator and gating pattern (`src/components/medscheck/medscheck-wizard.tsx`).
- Produces: `<RenewalWizard pharmacy={PharmacyDefaults | null} />` and `<AdaptationWizard pharmacy={PharmacyDefaults | null} />` — two thin shells that fix `decision.serviceType` to `"renewal"` / `"adaptation"` and render the shared steps with their own decision step; each step `<StepX data={AdaptationData} onChange={(next: AdaptationData) => void} />`; a new audit-view title `"adaptation.performed": "Adaptation or renewal performed"` with details `Service type: …`, `Prescriber notified: yes/no`.

Step behaviour (each gated):
- **Step original:** service type radio first, then the original prescription fields; `drugName` editable here only.
- **Step controlled:** the `isControlledSubstance` checkbox with a note that a route adaptation is prohibited and renewal is limited to 2 years.
- **Step renewal (renewal flow only):** shows quantity, days supply, refills, continuity rationale; the adaptation step (adaptation flow only) shows the change table (four rows, `route` row disabled when CS), new directions, rationale, guidelines consulted, labs considered, monitoring plan; and the consent confirmation checkbox (default unticked). Next is disabled while `renewalDaysSupplyError` reports an error or the CS 2-year rule blocks.
- **Step notify:** prescriber contact (prefilled from the original's prescriber), optional PCP, method radio, and the patient-advised checkbox (default unticked) listing the exact points to advise; then Download buttons for both PDFs via `downloadPdf` (`src/lib/pdf-helpers.ts`), plus the audit write and its "Recorded in the audit log" / failure text (the MedsCheck generate step's pattern).
- No save, no draft, no recall, no `console` calls with values.

- [ ] **Step 1: Write the failing wizard test**

```tsx
// key cases (full file follows the medscheck-wizard test's stubs and structure):
it("the renewal flow shows quantity fields and the adaptation flow shows the change table", async () => {
  // render <RenewalWizard/>: "Days supply" present, "Change the route" absent; <AdaptationWizard/>: the reverse
})
it("cannot reach Notify until the decision step's requirements are met", async () => {
  // fill the renewal flow lacking consent; expect Next disabled on step 4
})
it("disables the route change for a controlled substance", () => {
  // tick isControlledSubstance on step 3; the route input on step 4 is disabled
})
it("leaves nothing behind when unmounted", () => {
  // spy on localStorage.setItem/sessionStorage.setItem/console.log; render, type a drug name, unmount
  // expect no storage writes and no console output containing the name
})
it("downloads both PDFs and records the audit event with no patient data", async () => {
  // mock downloadPdf; complete a renewal; expect two downloads and recordAdaptationPerformed called
  // with { serviceType: "renewal", prescriberNotified: true, notificationFingerprint: /^[0-9a-f]{64}$/ }
  // and JSON.stringify of the input not matching the fixture's patient name
})
```

- [ ] **Step 2: Run test to verify it fails** — FAIL, cannot resolve the components.
- [ ] **Step 3: Implement the two wizards, steps, routes and tiles**

Each route copies the pharmacy-loading block from the assess page and renders its wizard in `PageShell`. The two tiles in `adaptation-entry.tsx` mirror `vaccination-entry.tsx` — `RenewalEntry` ("Renew a prescription", link `/renew`, `RefreshCcw` icon) and `AdaptationEntry` ("Adapt a prescription", link `/adapt`, `FilePenLine` icon; verify both icons exist in the installed lucide version) — both added to `src/app/page.tsx`. Wire the audit-view title and details.

- [ ] **Step 4: Run test to verify it passes** — all wizard and decision tests pass.
- [ ] **Step 5: Run the gates**

Run: `npm run lint && npm run typecheck && npm run test && npm run build`
Expected: all four pass with zero failures.

- [ ] **Step 6: Commit**

```bash
git add src/app/renew src/app/adapt src/app/page.tsx src/components/adaptation src/components/adaptation-entry.tsx src/lib/audit-view.ts src/__tests__/adaptation-*.test.tsx
git commit -m "feat(adaptation): renewal and adaptation wizards, routes and dashboard tiles"
```

---

### Task 6: Audit event and database script

**Files:**
- Create: `src/lib/adaptation-actions.ts`, `supabase/migrations/202611291400_audit_event_type_adaptation.sql`
- Modify: `supabase/migrations/APPLY-ALL.sql`, `src/lib/audit-actions.ts`, `src/__tests__/audit-view.test.ts`

**Interfaces:**
- Consumes: the MedsCheck audit pattern (`src/lib/medscheck-actions.ts`).
- Produces: `recordAdaptationPerformed(input: { serviceType: "renewal" | "adaptation"; prescriberNotified: boolean; notificationFingerprint: string }): Promise<{ ok: boolean }>` — strict input validation (exactly these three keys, service type from the union, fingerprint matching `/^[0-9a-f]{64}$/`), writes event `adaptation.performed`, returns `{ ok: false }` on any rejection.

- [ ] **Step 1: Write the failing test** — in `src/__tests__/adaptation-actions.test.ts`, the medscheck-actions test's cases (correct rpc call; rejects smuggled extra keys; reports failure; no pharmacy → no write), plus one asserting the audit-view test's expectations still hold after adding the title.
- [ ] **Step 2: Run test to verify it fails** — FAIL, cannot resolve `@/lib/adaptation-actions`.
- [ ] **Step 3: Implement** the server action, the event type in `audit-actions.ts`'s union, the migration file (`ALTER TYPE audit.event_type ADD VALUE IF NOT EXISTS 'adaptation.performed';`), and the same line appended to `APPLY-ALL.sql`.
- [ ] **Step 4: Run test to verify it passes** — all passed, including `src/__tests__/audit-view.test.ts`.
- [ ] **Step 5: Commit**

```bash
git add src/lib/adaptation-actions.ts src/lib/audit-actions.ts src/lib/audit-view.ts supabase/migrations src/__tests__/adaptation-actions.test.ts src/__tests__/audit-view.test.ts
git commit -m "feat(adaptation): audit record for each adaptation or renewal"
```

---

### Task 7: Project rules and progress notes

**Files:**
- Modify: workspace `AGENTS.md` (root, outside the repo), `notes.md`

- [ ] **Step 1: Edit root `AGENTS.md`** — the PMS-field line's second sentence becomes: "MedsCheck and prescription adaptation/renewal capture medications, allergies and health-relevant details because those decisions are about them; keep those fields in `MedsCheckData` / `AdaptationData` only."
- [ ] **Step 2: Add a line to `notes.md`** — `- [x] Prescription adaptation & renewal (DONE <date> — spec 2026-11-29; wizard at /adapt; prescription + prescriber notification PDFs; audit event adaptation.performed). OCP guideline implemented per spec §2; owner eye-check of both PDFs against OCP's prescription-contents list still to do before clinical use.`
- [ ] **Step 3: Commit**

```bash
git add notes.md
git commit -m "docs: prescription adaptation and renewal progress note"
```

---

## Final manual check

Before clinical use, the product owner opens the wizard in `npm run dev` with a made-up patient, completes one renewal and one adaptation, and compares both printed PDFs against the OCP prescription-contents list in the spec's §2 table, item by item.
