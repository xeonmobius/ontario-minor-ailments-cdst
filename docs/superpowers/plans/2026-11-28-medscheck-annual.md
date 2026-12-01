# MedsCheck Annual Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A four-step form at `/medscheck` that writes one entry into the four Ontario ministry MedsCheck Annual PDF forms, which the pharmacist then opens in Adobe Reader, signs and prints.

**Architecture:** The ministry PDFs are dynamic Adobe (XFA) forms whose values live in one XML data section inside the file. The app builds that XML from a single `MedsCheckData` object, one builder per form, and uses `pdf-lib` in the browser to replace the template's data section. Nothing is drawn, measured or flattened. State lives in memory only.

**Tech Stack:** Next.js 16.2.6, React 19, Tailwind v4, existing `src/components/ui/*` primitives, `pdf-lib` (new), vitest.

**Spec:** `docs/superpowers/specs/2026-11-24-medscheck-annual-design.md`

## Global Constraints

- Work from `cdst-app/`. Branch: `specs/medscheck-annual`.
- Modules under `src/lib/medscheck/` import each other by relative path only (no `@/` alias), so `npx tsx scripts/medscheck-fixture.ts` can run them.
- The data section must not start with an XML declaration. It causes "xml processing instruction not at start of external entity" in Reader.
- Every value is XML-escaped by `toDataXml`. No other code path builds XML.
- Dates are written as `YYYY-MM-DD`. Dropdowns are written as their displayed text. A ticked checkbox is `1`; an unticked checkbox is omitted.
- Service type is always the text `MedsCheck Annual`. Interview location is always `Pharmacy`.
- No patient data is persisted, logged, sent to a server, or put in a URL or file name.
- No clinical checkbox is pre-ticked. Only pharmacy, pharmacist, date, service type and location are prefilled.
- Signature boxes are left empty on all four forms.
- File names: `medscheck-1-acknowledgement.pdf`, `medscheck-2-worksheet.pdf`, `medscheck-3-record.pdf`, `medscheck-4-notification.pdf`.
- Gates before the last commit: `npm run lint`, `npm run typecheck`, `npm run test` (about 8 known failures from `parse-ailments` ENOENT are not regressions), `npm run build`.
- Never run `screencapture` or read the user's display. Dynamic forms cannot be rendered on this machine; the product owner checks them in Adobe Reader.

## Review Focus

1. A medication name or note containing `<`, `&` or `"` must not break the form. Pinned in Task 2.
2. A pasted profile with Windows line endings, blank lines, or trailing tabs must produce one row per non-empty line and never an empty-name row. Pinned in Task 6.
3. Zero medications, exactly three, and more than three: generate must block on zero, and four or more must write three fixed rows plus one repeating row each. Pinned in Tasks 3 and 6.
4. An empty optional field must be omitted, never written as the text `undefined`, `null` or an empty element that clears a default. Pinned in Task 2.
5. A template that fails to fetch must stop all four downloads and keep the wizard state. Pinned in Task 7.

---

### Task 1: Templates, `pdf-lib`, and the fill function

**Files:**
- Create: `public/medscheck/4975-47e.pdf`, `public/medscheck/4967-47e.pdf`, `public/medscheck/4968-47e.pdf`, `public/medscheck/4976-47e.pdf`
- Modify: `package.json`
- Create: `src/lib/medscheck/fill.ts`
- Test: `src/__tests__/medscheck-fill.test.ts`

**Interfaces:**
- Produces:
  - `type MedsCheckFormId = "4975-47e" | "4967-47e" | "4968-47e" | "4976-47e"`
  - `MEDSCHECK_FORM_IDS: readonly MedsCheckFormId[]` in the order acknowledgement, worksheet, record, notification
  - `MEDSCHECK_FILE_NAMES: Record<MedsCheckFormId, string>` with the four names from Global Constraints
  - `class MedscheckTemplateError extends Error`
  - `loadTemplate(form: MedsCheckFormId): Promise<Uint8Array>`
  - `fillTemplate(template: Uint8Array, dataXml: string): Promise<Uint8Array>`
  - `downloadFilledForm(bytes: Uint8Array, form: MedsCheckFormId): void`
  - `readTemplatePacket(template: Uint8Array, packet: "template" | "datasets"): Promise<string>`

- [ ] **Step 1: Add the four blank ministry forms**

Copy the unmodified 2022/11 English forms into `public/medscheck/` under the names above. They are at `/tmp/medscheck-pdfs/`. If that folder is gone, download each from the Central Forms Repository: `https://forms.mgcs.gov.on.ca/dataset/<number>` for `4975-47`, `4967-47`, `4968-47`, `4976-47`, taking the English `-47e.pdf` link. About 9 MB total.

- [ ] **Step 2: Install the library**

Run: `npm install pdf-lib`

- [ ] **Step 3: Write the failing test**

The file starts with `// @vitest-environment node`. It reads the templates with `readFileSync` from `public/medscheck/`.

```ts
import { readFileSync } from "node:fs"
import { PDFDocument, PDFName } from "pdf-lib"
import { fillTemplate, readTemplatePacket, loadTemplate, MedscheckTemplateError } from "@/lib/medscheck/fill"

const template = new Uint8Array(readFileSync("public/medscheck/4968-47e.pdf"))
const xml = '<xfa:datasets xmlns:xfa="http://www.xfa.org/schema/xfa-data/1/"><xfa:data><form1><page1><patientInformation><lastName>TEST</lastName></patientInformation></page1></form1></xfa:data></xfa:datasets>'

it("replaces the data section and leaves every other packet unchanged", async () => {
  const before = await readTemplatePacket(template, "template")
  const filled = await fillTemplate(template, xml)
  expect(await readTemplatePacket(filled, "datasets")).toContain("<lastName>TEST</lastName>")
  expect(await readTemplatePacket(filled, "template")).toBe(before)
})

it("writes a file that reloads and still exposes an XFA form", async () => {
  const filled = await fillTemplate(template, xml)
  const doc = await PDFDocument.load(filled)
  expect(doc.catalog.getOrCreateAcroForm().dict.get(PDFName.of("XFA"))).toBeDefined()
})

it("throws MedscheckTemplateError when a template cannot be fetched", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404 }))
  await expect(loadTemplate("4968-47e")).rejects.toBeInstanceOf(MedscheckTemplateError)
  vi.unstubAllGlobals()
})
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npx vitest run src/__tests__/medscheck-fill.test.ts`
Expected: FAIL, cannot resolve `@/lib/medscheck/fill`.

- [ ] **Step 5: Implement `fill.ts`**

`fillTemplate` loads the document with `PDFDocument.load(template, { updateMetadata: false })`, reads the `/XFA` array from `acroForm.dict`, finds the entry whose name (even index) contains `datasets`, and replaces the following stream (odd index) with `new PDFRawStream(pdf.context.obj({ Length: bytes.length }), bytes)`. `pdf-lib` exposes no typed accessor for this array; cast to a type with `size()` and `get(i)`. Do not compress the stream.

`loadTemplate` fetches `/medscheck/${form}.pdf` and throws `MedscheckTemplateError` with the status when `ok` is false.

`downloadFilledForm` creates a `Blob` of type `application/pdf`, triggers a download through an anchor, and revokes the object URL.

- [ ] **Step 6: Run test to verify it passes**

Run: `npx vitest run src/__tests__/medscheck-fill.test.ts`
Expected: 3 passed.

- [ ] **Step 7: Commit**

```bash
git add public/medscheck package.json package-lock.json src/lib/medscheck/fill.ts src/__tests__/medscheck-fill.test.ts
git commit -m "feat(medscheck): add ministry form templates and XFA data-section fill"
```

---

### Task 2: Types, defaults, and the XML data builder

**Files:**
- Modify: `src/types/index.ts`
- Create: `src/lib/medscheck/data-xml.ts`, `src/lib/medscheck/defaults.ts`
- Test: `src/__tests__/medscheck-data-xml.test.ts`

**Interfaces:**
- Produces in `src/types/index.ts`:
  - `type MedsCheckMedType = "rx" | "otc" | "nhp"`
  - `type MedsCheckYesNo = "yes" | "no"`
  - `interface MedsCheckMedication { id: string; name: string; strength: string; dosageForm: string; directions: string; indication: string; type: MedsCheckMedType | null; adherenceIssue: MedsCheckYesNo | null; patientComments: string; pharmacistNotes: string; recordComments: string }`
  - `interface MedsCheckDiscontinued { id: string; name: string; strength: string; dosageForm: string; previousDirections: string; notes: string }`
  - `interface MedsCheckIssue { id: string; issueType: string; conditionNotAddressed: string; suggestedTherapy: string; actionTaken: string }`
  - `interface MedsCheckProvider { lastName: string; firstName: string; designation: string; phone: string; fax: string; email: string }`
  - `interface MedsCheckAddress { unitNo: string; streetNo: string; streetName: string; poBox: string; city: string; province: string; postalCode: string }`
  - `interface MedsCheckPatient { lastName: string; firstName: string; gender: string; dateOfBirth: string; healthCardNumber: string; phone: string; email: string; address: MedsCheckAddress }`
  - `interface MedsCheckCaregiver { lastName: string; firstName: string; phone: string; email: string; notes: string }`
  - `interface MedsCheckFlag { answer: MedsCheckYesNo | null; detail: string }`
  - `interface MedsCheckLifestyle { tobacco: MedsCheckFlag; recreationalDrugs: MedsCheckFlag; alcohol: MedsCheckFlag; exercise: MedsCheckFlag; other: MedsCheckFlag; smokingCessation: boolean; cigarettesPerDay: string }`
  - `interface MedsCheckFollowUpProvider { id: string; lastName: string; firstName: string; specialty: string }`
  - `interface MedsCheckData` with fields: `patient`, `caregiver`, `provider`, `allergies`, `noKnownAllergies: boolean`, `acknowledgementConfirmed: boolean`, `acknowledgementDate: string`, `medications: MedsCheckMedication[]`, `discontinued: MedsCheckDiscontinued[]`, `noTherapeuticIssues: boolean`, `issues: MedsCheckIssue[]`, `lifestyle`, `comorbidities: string`, `clinicalNeed: string`, `characteristics: MedsCheckFlag[]` (one per checkbox key, `detail` is the "specify" box), `sources: string[]`, `checklist: string[]`, `followUpProviders: MedsCheckFollowUpProvider[]`, `summary`, `patientGoals`, `whatIWillDo`, `resources`, `otherFollowUp` (all `string`), `reviewDate: string`, `reviewTime: string`, `pharmacistName: string`, `pharmacistLicense: string`, and `pharmacy: { name: string; address: MedsCheckAddress; phone: string; fax: string }`
- Produces in `data-xml.ts`:
  - `type DataValue = string | number | DataNode | DataValue[] | null | undefined`
  - `interface DataNode { [key: string]: DataValue }`
  - `escapeXml(value: string): string` escaping `& < > " '`
  - `toDataXml(root: DataNode): string` wrapping `root` in `<xfa:datasets xmlns:xfa="http://www.xfa.org/schema/xfa-data/1/"><xfa:data>`, omitting `null`, `undefined` and `""` values, emitting no declaration
  - `todayIsoDate(now?: Date): string`
- Produces in `defaults.ts`:
  - `createEmptyMedsCheck(input: { pharmacistName: string; pharmacistLicense: string; pharmacy: PharmacyDefaults | null; today: string }): MedsCheckData` with every clinical field empty or `null`, `characteristics` holding one unticked flag per key of `MEDSCHECK_CHARACTERISTICS`, `sources` and `checklist` empty
  - `newMedication(): MedsCheckMedication` (empty fields, `id` from `crypto.randomUUID()`)

- [ ] **Step 1: Write the failing test**

```ts
import { escapeXml, toDataXml } from "@/lib/medscheck/data-xml"
import { createEmptyMedsCheck, newMedication } from "@/lib/medscheck/defaults"

it("escapes every character that can break XML", () => {
  expect(escapeXml(`a & b <c> "d" 'e'`)).toBe(`a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos;`)
})

it("emits no XML declaration and parses back without a script element", () => {
  const xml = toDataXml({ form1: { name: `<script>alert(1)</script>` } })
  expect(xml.startsWith("<?xml")).toBe(false)
  const doc = new DOMParser().parseFromString(xml, "application/xml")
  expect(doc.querySelector("parsererror")).toBeNull()
  expect(doc.querySelector("script")).toBeNull()
})

it("omits empty, null and undefined values and keeps 0 and false-like strings", () => {
  expect(toDataXml({ a: "", b: null, c: undefined, d: "0", e: ["x", "y"] })).not.toMatch(/<a>|<b>|<c>|undefined|null/)
  expect(toDataXml({ a: "", b: null, c: undefined, d: "0", e: ["x", "y"] })).toContain("<d>0</d><e>x</e><e>y</e>")
})

it("starts every clinical checkbox unticked and prefills only pharmacy, pharmacist and date", () => {
  const data = createEmptyMedsCheck({ pharmacistName: "Jane Doe", pharmacistLicense: "12345", pharmacy: null, today: "2026-11-28" })
  expect(data.characteristics.map((c) => c.answer).every((a) => a === null)).toBe(true)
  expect(data.medications).toEqual([])
  expect(data.allergies).toBe("")
  expect(data.pharmacistLicense).toBe("12345")
  expect(data.reviewDate).toBe("2026-11-28")
  expect(newMedication().name).toBe("")
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/medscheck-data-xml.test.ts`
Expected: FAIL, cannot resolve the modules.

- [ ] **Step 3: Implement the types, `data-xml.ts`, and `defaults.ts`**

`toDataXml` is a recursive serializer. Arrays repeat the parent element name once per item. `todayIsoDate` returns `YYYY-MM-DD` in local time. `MEDSCHECK_CHARACTERISTICS` is defined in Task 4's `field-maps.ts`; until then define it locally in `defaults.ts` and move it in Task 4.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/medscheck-data-xml.test.ts`
Expected: 4 passed.

- [ ] **Step 5: Commit**

```bash
git add src/types/index.ts src/lib/medscheck/data-xml.ts src/lib/medscheck/defaults.ts src/__tests__/medscheck-data-xml.test.ts
git commit -m "feat(medscheck): add MedsCheckData types and XFA data-section builder"
```

---

### Task 3: Field maps and builders for the Record, Acknowledgement and Notification

**Files:**
- Create: `src/lib/medscheck/field-maps.ts`, `src/lib/medscheck/build-datasets.ts`, `src/lib/medscheck/template-fields.ts`
- Test: `src/__tests__/medscheck-build-datasets.test.ts`, `src/__tests__/medscheck-fixtures.ts`

**Interfaces:**
- Consumes: `DataNode` (Task 2), `MedsCheckFormId`, `readTemplatePacket` (Task 1).
- Produces in `field-maps.ts`:
  - `LEFT_EMPTY: Record<MedsCheckFormId, { path: string; reason: string }[]>`
  - `MEDSCHECK_ISSUE_TYPES: readonly string[]` with the nine Worksheet issue texts taken verbatim from the template's `symptomOrConditionNotAddressed` items
  - `MEDSCHECK_SOURCES`, `MEDSCHECK_CHECKLIST`: readonly string arrays of checkbox element names
- Produces in `template-fields.ts`:
  - `listDataFields(templateXml: string): { path: string; name: string; readOnly: boolean }[]` listing every named `<field>` that is not `bind match="none"` and not a `button`, `path` being the dotted element names below `form1`
- Produces in `build-datasets.ts`:
  - `buildRecordNode(data: MedsCheckData): DataNode`, `buildAcknowledgementNode(data)`, `buildNotificationNode(data)`, `buildWorksheetNode(data)` (all return the inner `form1` object)
  - `buildDatasets(form: MedsCheckFormId, data: MedsCheckData): string` returning `toDataXml({ form1: node })`
  - `flattenDataPaths(node: DataNode): string[]` returning the dotted path of every element the serializer would emit, container elements included
- Produces in the test fixtures file: `fullMedsCheckData(): MedsCheckData` (every field filled, five medications, two issues) and `parseDataXml(xml: string): Document`.

- [ ] **Step 1: Write the failing test**

```ts
it("writes the first three medications into the fixed rows and the rest into repeating rows", () => {
  const doc = parseDataXml(toDataXml({ form1: buildRecordNode(fullMedsCheckData()) }))
  const table = doc.querySelector("Table1")!
  expect(table.querySelectorAll(":scope > Row1, :scope > Row2, :scope > Row3")).toHaveLength(3)
  expect(table.querySelectorAll(":scope > Row8")).toHaveLength(2)
  expect(table.querySelector("Row1 Cell1")!.textContent).toBe("ATORVASTATIN 20MG TABLET")
  expect(table.querySelector("Row1 Cell2")!.textContent).toBe("Cholesterol")
})

it("writes zero medications when the list is empty", () => {
  const data = fullMedsCheckData(); data.medications = []
  const doc = parseDataXml(toDataXml({ form1: buildRecordNode(data) }))
  expect(doc.querySelectorAll("Table1 > Row1, Table1 > Row8")).toHaveLength(0)
})

it("writes the service type as text, dates as YYYY-MM-DD, and the acknowledgement checkbox as 1", () => {
  const record = parseDataXml(toDataXml({ form1: buildRecordNode(fullMedsCheckData()) }))
  expect(record.querySelector("medsCheck")!.textContent).toBe("MedsCheck Annual")
  expect(record.querySelector("medsCheckDate")!.textContent).toBe("2026-11-28")
  expect(record.querySelector("location")!.textContent).toBe("Pharmacy")
  const ack = parseDataXml(toDataXml({ form1: buildAcknowledgementNode(fullMedsCheckData()) }))
  expect(ack.querySelector("medsCheckAnnual")!.textContent).toBe("1")
})

it("sets the notification to 1 when there are no issues and 2 with the issue text when there are", () => {
  const data = fullMedsCheckData()
  const withIssues = parseDataXml(toDataXml({ form1: buildNotificationNode(data) }))
  expect(withIssues.querySelector("inspectiongrp")!.textContent).toBe("2")
  expect(withIssues.querySelector("issues issues")!.textContent).toContain(data.issues[0].issueType)
  data.noTherapeuticIssues = true; data.issues = []
  expect(parseDataXml(toDataXml({ form1: buildNotificationNode(data) })).querySelector("inspectiongrp")!.textContent).toBe("1")
})
```

Add one more test asserting `buildWorksheetNode` writes `preparedBy > pharmacistFullName` as `Doe, Jane`, `medsCheck` as `MedsCheck Annual`, and one `page2 > currentMedication > medication` element per medication.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/medscheck-build-datasets.test.ts`
Expected: FAIL, cannot resolve the modules.

- [ ] **Step 3: Implement `template-fields.ts`, `field-maps.ts`, `build-datasets.ts`, and the fixtures**

Element paths are in the spec's Appendix A. Follow these rules:
- A flag with `answer: "yes"` writes its checkbox `1` and its detail; `"no"` writes the detail nowhere; `null` writes nothing.
- On the Record, `Cell1` is `[name, strength, dosageForm].filter(Boolean).join(" ")`, `Cell2` is `indication`, `Cell3` is `directions`, `Cell4` is `recordComments`.
- `LEFT_EMPTY` starts with: `medsCheckSignature` and the Record's pharmacy label area (read-only or not a field); `page1.issues.pharmacistFullName` and `page1.issues.pharmacistSignature` on the Notification (unbound); `page1.address.pages` (pharmacist counts the pages); every signature and `comments` field on the Acknowledgement.
- `flattenDataPaths` must treat an array of objects as emitting the array's own key once.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/medscheck-build-datasets.test.ts`
Expected: all passed.

- [ ] **Step 5: Commit**

```bash
git add src/lib/medscheck/field-maps.ts src/lib/medscheck/template-fields.ts src/lib/medscheck/build-datasets.ts src/__tests__/medscheck-build-datasets.test.ts src/__tests__/medscheck-fixtures.ts
git commit -m "feat(medscheck): build XFA data for the four ministry forms"
```

---

### Task 4: Field-map completeness against the real templates

**Files:**
- Modify: `src/lib/medscheck/field-maps.ts` (move `MEDSCHECK_CHARACTERISTICS` here), `src/lib/medscheck/defaults.ts`
- Test: `src/__tests__/medscheck-field-map-completeness.test.ts`

**Interfaces:**
- Consumes: `listDataFields`, `flattenDataPaths`, `buildDatasets`, `LEFT_EMPTY`, `fullMedsCheckData`, `readTemplatePacket`.

- [ ] **Step 1: Write the failing test**

File starts with `// @vitest-environment node`.

```ts
it.each(MEDSCHECK_FORM_IDS)("%s: every fillable field on the ministry template is written or deliberately left empty", async (form) => {
  const template = new Uint8Array(readFileSync(`public/medscheck/${form}.pdf`))
  const fields = listDataFields(await readTemplatePacket(template, "template"))
  const written = new Set(flattenDataPaths(buildDatasetsNodeForTest(form)))
  const leftEmpty = new Set(LEFT_EMPTY[form].map((e) => e.path))
  const missing = fields.filter((f) => !written.has(f.path) && !leftEmpty.has(f.path)).map((f) => f.path)
  expect(missing).toEqual([])
})

it("lists every read-only data field on the Worksheet in LEFT_EMPTY or as written", async () => {
  const template = new Uint8Array(readFileSync("public/medscheck/4967-47e.pdf"))
  const readOnly = listDataFields(await readTemplatePacket(template, "template")).filter((f) => f.readOnly).map((f) => f.path)
  expect(readOnly.length).toBeGreaterThan(20)
})
```

`buildDatasetsNodeForTest` is a test helper that calls `buildDatasets(form, fullMedsCheckData())`, parses the XML, and returns the `form1` node converted back to a `DataNode`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/medscheck-field-map-completeness.test.ts`
Expected: FAIL with a non-empty `missing` list naming unmapped template fields.

- [ ] **Step 3: Close the gap the test reports**

For each path in `missing`: add it to the matching builder if the wizard collects it, or to `LEFT_EMPTY` with a reason if it does not. Do not add a path to `LEFT_EMPTY` without a reason.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/medscheck-field-map-completeness.test.ts`
Expected: 5 passed.

- [ ] **Step 5: Commit**

```bash
git add src/lib/medscheck src/__tests__/medscheck-field-map-completeness.test.ts
git commit -m "test(medscheck): lock the field maps against the ministry templates"
```

---

### Task 5: Fixture forms and the Reader check

**Files:**
- Create: `scripts/medscheck-fixture.ts`
- Modify: `.gitignore` (add `.medscheck-fixture/`), `package.json` (add `"medscheck:fixture": "tsx scripts/medscheck-fixture.ts"`)

**Interfaces:**
- Consumes: `fillTemplate`, `buildDatasets`, `fullMedsCheckData` (the fixtures file exports it from `src/__tests__/`; if `tsx` cannot import it, move `fullMedsCheckData` to `src/lib/medscheck/fixtures.ts` and re-export it).
- Produces: `npm run medscheck:fixture` writing the four filled PDFs with fake data into `.medscheck-fixture/`.

- [ ] **Step 1: Write the script and add the npm script**

- [ ] **Step 2: Run it**

Run: `npm run medscheck:fixture`
Expected: four files in `.medscheck-fixture/`, no error.

- [ ] **Step 3: Product owner checks the four files in Adobe Reader**

This is a gate. Do not start Task 7 until it is answered. Ask the product owner to open each file and report, for each item, "shows" or "missing":
1. Record: "MedsCheck Annual" in the service box.
2. Acknowledgement: the MedsCheck Annual checkbox ticked, and the date.
3. Notification: the second statement ticked, and the Issues text. Report whether the pharmacist name box is empty.
4. Worksheet: service type, health card number, pharmacy address.
5. Worksheet, the deciding item: with a lifestyle checkbox ticked by data, does the detail box next to it show its written value? Same for one "specify" box under patient characteristics, one under sources consulted, and one under the checklist.
6. Worksheet: the medication rows, the discontinued rows, the issue rows, and the follow-up provider rows.
7. Print preview of each: complete pages, no cut-off text.

- [ ] **Step 4: Branch on the answer to item 5**
- If detail values **show**: no change. Record the result in the commit message.
- If detail values **do not show**: in `buildWorksheetNode`, stop writing the checkbox and the detail for every read-only dependent group, add those checkbox paths to `LEFT_EMPTY` with reason `"detail box is read-only until ticked in Reader; pharmacist completes"`, and add `export const READER_ONLY_FIELDS: { label: string; path: string }[]` to `field-maps.ts` so Task 7 can list them on the generate step. Update Task 4's test if paths move to `LEFT_EMPTY`.

- [ ] **Step 5: Commit**

```bash
git add scripts/medscheck-fixture.ts .gitignore package.json src/lib/medscheck
git commit -m "chore(medscheck): fixture generator for the Adobe Reader check"
```

---

### Task 6: Paste parser and validation

**Files:**
- Create: `src/lib/medscheck/parse-medication-paste.ts`, `src/lib/medscheck/validate.ts`
- Test: `src/__tests__/medscheck-parse-paste.test.ts`, `src/__tests__/medscheck-validate.test.ts`

**Interfaces:**
- Consumes: `newMedication`, `MedsCheckData`.
- Produces:
  - `parseMedicationPaste(text: string): MedsCheckMedication[]`
  - `interface MedsCheckIssue { field: string; message: string }` (name it `MedsCheckValidationIssue` if `MedsCheckIssue` is already taken by the therapeutic issue type; it is, so use `MedsCheckValidationIssue`)
  - `validateMedsCheck(data: MedsCheckData): MedsCheckValidationIssue[]`
  - `eligibilityWarning(data: MedsCheckData): string | null`

- [ ] **Step 1: Write the failing tests**

```ts
it("makes one row per non-empty line, with tab-separated columns in name, strength, form, directions order", () => {
  expect(parseMedicationPaste("ATORVASTATIN 20MG\t20mg\ttablet\t1 tab nightly\n\nMETFORMIN 500MG\r\n")).toEqual([
    expect.objectContaining({ name: "ATORVASTATIN 20MG", strength: "20mg", dosageForm: "tablet", directions: "1 tab nightly" }),
    expect.objectContaining({ name: "METFORMIN 500MG", strength: "", directions: "" }),
  ])
})

it("never drops a line and never produces an empty-name row", () => {
  const rows = parseMedicationPaste("   \n\t\n\n??? <weird> & line\t\t\n")
  expect(rows).toHaveLength(1)
  expect(rows[0].name).toBe("??? <weird> & line")
})

it("returns no rows for blank input", () => {
  expect(parseMedicationPaste("")).toEqual([])
})
```

Validation tests, each asserting `validateMedsCheck(data).map((i) => i.field)`:
- full fixture returns `[]`.
- each removed in turn returns that field: `patient.lastName`, `patient.firstName`, `patient.dateOfBirth`, `patient.phone`, `patient.healthCardNumber`, `provider.lastName`, `provider.faxNumber`, `pharmacistName`, `pharmacistLicense`, `acknowledgementConfirmed`.
- no medications returns `medications`; one medication with an empty name returns `medications.0.name`.
- empty allergies with `noKnownAllergies === false` returns `allergies`; with `true` returns nothing for allergies.
- `eligibilityWarning` returns `null` for three or more `type: "rx"` medications and the exact text `"MedsCheck Annual requires three or more prescription medications for a chronic condition."` for two.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/__tests__/medscheck-parse-paste.test.ts src/__tests__/medscheck-validate.test.ts`
Expected: FAIL, cannot resolve the modules.

- [ ] **Step 3: Implement both modules**

The parser splits on `/\r\n|\n|\r/`, trims each line, skips empty ones, and splits on tabs with a trailing-empty-column trim.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/__tests__/medscheck-parse-paste.test.ts src/__tests__/medscheck-validate.test.ts`
Expected: all passed.

- [ ] **Step 5: Commit**

```bash
git add src/lib/medscheck/parse-medication-paste.ts src/lib/medscheck/validate.ts src/__tests__/medscheck-parse-paste.test.ts src/__tests__/medscheck-validate.test.ts
git commit -m "feat(medscheck): paste parser and generate-time validation"
```

---

### Task 7: Wizard, route, and dashboard tile

**Files:**
- Create: `src/app/medscheck/page.tsx`, `src/components/medscheck-entry.tsx`, `src/components/medscheck/medscheck-wizard.tsx`, `src/components/medscheck/step-patient.tsx`, `step-medications.tsx`, `step-review.tsx`, `step-generate.tsx`
- Modify: `src/app/page.tsx`
- Test: `src/__tests__/medscheck-step-medications.test.tsx`, `src/__tests__/medscheck-step-generate.test.tsx`

**Interfaces:**
- Consumes: everything from Tasks 1 to 6.
- Produces: `<MedsCheckWizard pharmacy={PharmacyDefaults | null} />`, and each step as `<StepX data={MedsCheckData} onChange={(next: MedsCheckData) => void} />`.

- [ ] **Step 1: Route and tile**

`src/app/medscheck/page.tsx` is a server component that copies the pharmacy loading block from `src/app/assess/[ailment]/page.tsx` (the `pharmacies` select and the `pharmacyDefaults` mapping) and renders `<PageShell><MedsCheckWizard ... /></PageShell>`. `medscheck-entry.tsx` mirrors `vaccination-entry.tsx` with a `Pill` icon (or another lucide icon that exists in the installed version), title "MedsCheck Annual", and link to `/medscheck`. Add it under `<VaccinationEntry />` in `src/app/page.tsx`.

- [ ] **Step 2: Write the failing medication-step test**

```ts
it("pasted text becomes rows the pharmacist can see and delete", async () => {
  const onChange = vi.fn()
  const data = createEmptyMedsCheck(fixtureInput)
  render(<StepMedications data={data} onChange={onChange} />)
  await userEvent.type(screen.getByLabelText("Paste from PMS profile"), "ATORVASTATIN 20MG\t20mg\ttablet\t1 tab nightly")
  await userEvent.click(screen.getByRole("button", { name: "Add pasted rows" }))
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ medications: [expect.objectContaining({ name: "ATORVASTATIN 20MG", strength: "20mg" })] }))
})

it("Enter in the last new-row field adds the row", async () => {
  // type into "New medication name", press Enter in "New medication directions"
  // assert onChange was called with one medication whose name matches
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/__tests__/medscheck-step-medications.test.tsx`
Expected: FAIL, cannot resolve the component.

- [ ] **Step 4: Implement `step-medications.tsx`**

A table of existing rows with labelled inputs, a delete button per row (`aria-label` "Delete row N"), a paste textarea with the label above, and a new-row form. Below the table, when `eligibilityWarning(data)` is non-null, render an `<Alert>` with that text and a checkbox labelled "I confirm this patient qualifies" that writes `eligibilityConfirmed: true` (add this boolean to `MedsCheckData`, default `false`). "Next" is disabled while a warning is shown and unconfirmed.

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/__tests__/medscheck-step-medications.test.tsx`
Expected: passed.

- [ ] **Step 6: Write the failing generate-step test**

```ts
it("blocks when validation fails and names the fields", () => {
  render(<StepGenerate data={invalidData} />)
  expect(screen.getByRole("button", { name: "Download forms" })).toBeDisabled()
  expect(screen.getByRole("alert")).toHaveTextContent("Patient last name")
})

it("stops at the first failed template and keeps the button usable", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }))
  render(<StepGenerate data={fullMedsCheckData()} />)
  await userEvent.click(screen.getByRole("button", { name: "Download forms" }))
  expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded")
  expect(screen.getByRole("button", { name: "Download forms" })).toBeEnabled()
  expect(downloadFilledForm).not.toHaveBeenCalled()
  vi.unstubAllGlobals()
})
```

Mock `downloadFilledForm` with `vi.mock`.

- [ ] **Step 7: Run test to verify it fails, then implement `step-generate.tsx`**

Load all four templates first with `Promise.all`. Only when all four resolve, fill and download each in order. Any failure shows "The ministry forms could not be loaded. Check your connection and try again." and downloads nothing. Also render the fixed note: "These forms open only in Adobe Reader or Acrobat. Print or save from Reader before filing or faxing." and, if `READER_ONLY_FIELDS` exists from Task 5, the list of boxes to complete in Reader.

- [ ] **Step 8: Implement the remaining steps and the wizard**

- `medscheck-wizard.tsx`: `"use client"`, `useState<MedsCheckData>` initialised from `createEmptyMedsCheck`, `step` 0 to 3, a `StepIndicator`-style row with the labels Patient, Medications, Review notes, Generate, and Back and Next buttons. Next is disabled on step 0 until `acknowledgementConfirmed` is true and on step 1 per Step 4 above.
- `step-patient.tsx`: patient, caregiver, provider, acknowledgement date (defaults to today) and the confirm checkbox "The patient or agent has agreed to the MedsCheck Annual service and will sign the acknowledgement".
- `step-review.tsx`: allergies with a "No known allergies or intolerances" checkbox (ticking it clears and disables the text box), lifestyle, co-morbidities, clinical need, characteristics, sources, discontinued rows, the "No therapeutic issues identified" toggle, issues rows, checklist, follow-up providers, summary and goals. Every checkbox starts unticked.
- No save, no draft, no recall, no `console` calls with values.
- Every input has a visible `<Label htmlFor>`. Tab moves across a row and Enter adds a row. The validation list on the generate step is an `aria-live="polite"` region, and the eligibility warning is text with an icon, never colour alone.

- [ ] **Step 9: Run the gates**

Run: `npm run lint && npm run typecheck && npm run test && npm run build`
Expected: lint and typecheck clean; tests pass apart from the known `parse-ailments` failures; build succeeds.

- [ ] **Step 10: Commit**

```bash
git add src/app/medscheck src/app/page.tsx src/components/medscheck src/components/medscheck-entry.tsx src/types/index.ts src/__tests__/medscheck-step-*.test.tsx
git commit -m "feat(medscheck): MedsCheck Annual wizard, route and dashboard tile"
```

---

### Task 8: Project rules and progress notes

**Files:**
- Modify: `AGENTS.md` (workspace root, not in the repo), `notes.md`

- [ ] **Step 1: Edit root `AGENTS.md`**

Line 46 becomes: "`@react-pdf/renderer` for all document output, except the four MedsCheck ministry forms (`src/lib/medscheck/`), which are filled with `pdf-lib`. PDFs are the primary deliverable; every PDF the app generates carries a PMS-boundary disclaimer. The four ministry MedsCheck forms carry the ministry's own text instead and must not be altered."

Line 57 becomes: "PMS-owned fields (allergies, currentMeds, pregnant, breastfeeding, ohip, doctorLicense) were deliberately removed from the minor-ailments `PatientInfo` — do not reintroduce them there. MedsCheck captures medications, allergies and health card number because a medication review is about them; keep those fields in `MedsCheckData` only."

- [ ] **Step 2: Add a line to `notes.md`**

`- [x] MedsCheck Annual (DONE <date> — spec 2026-11-24, fills the four ministry forms' XFA data section; Reader-verified for <list what the product owner confirmed>)`

Mark it `[ ]` with the pending item named if Task 5's Reader check is still outstanding.

- [ ] **Step 3: Commit**

```bash
git add notes.md
git commit -m "docs: MedsCheck Annual progress note"
```

---

## Final manual check

Before calling the feature done, the product owner runs through the wizard in `npm run dev` with a made-up patient, downloads the four forms, opens each in Adobe Reader, and confirms the same seven items as Task 5 Step 3.
