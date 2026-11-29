# MedsCheck Annual — Design

**Date:** 2026-11-24 (revised 2026-11-28 after a fill test in Adobe Reader)
**Status:** Approved design, pending spec review
**Scope:** MedsCheck Annual only

---

## 1. Purpose

Ontario pharmacists can bill the Ministry of Health for an annual medication review (MedsCheck Annual). Doing one today means filling in up to four separate ministry PDF forms by hand, mostly by retyping the same patient, pharmacy and medication details into each one. The pharmacist who owns this app named that repetition as the main cost of the service.

This feature adds a **MedsCheck Annual workflow** to the CDST: one short form, filled in once, that writes its values into the four ministry forms. The pharmacist then opens each form in Adobe Reader, checks it, signs it and prints it.

**Success looks like:** a pharmacist documents an annual review from one entry screen in a few minutes, and the four ministry forms come out complete on the first pass.

**Non-goals.** This feature does not submit the ODB claim, send the fax, store anything about the patient, check for interactions or allergies, or produce any other MedsCheck service type (see §9).

---

## 2. Program rules this design is built on

Source: Ministry of Health and Long-Term Care, *Professional Pharmacy Services Guidebook 3.0* (July 2016), plus the current ministry forms (2022/11 editions) from the Central Forms Repository.

| Rule | What the source says |
|---|---|
| Who qualifies | Ontario resident, valid Ontario health card, taking at least three prescription medications for a chronic condition |
| Where | In person, in the community pharmacy, with privacy. Not by phone or video |
| Patient acknowledgement | The patient signs the Acknowledgement form each year, before the review and before the claim |
| Documentation on file | Acknowledgement, Pharmacist's Worksheet, Personal Medication Record, proof the Record was sent to the prescriber. Kept for ten years |
| Fee (guidebook) | $60 per patient per year, PIN 93899979, claimed on the day of the service |

**Currency caveat.** The guidebook is from 2016. News reporting in late 2025 said the Ministry was reviewing the program. The fee, PIN and rules above are the guidebook's wording and have not been checked against a newer Ministry source. The app does not bill, so a change in fee or PIN does not affect it; a change in form layout or required documentation would.

---

## 3. The four forms

| Form | Number | Layout rule in the guidebook | Signed by |
|---|---|---|---|
| MedsCheck Patient Acknowledgement of Professional Pharmacy Service | 4975-47E | Must look exactly like the ministry form | Patient or agent |
| Pharmacists Worksheet | 4967-47E | May be adapted, but every ministry field must be present | Pharmacist |
| MedsCheck Personal Medication Record | 4968-47E | Must look exactly like the ministry form | Pharmacist, with date |
| Healthcare Provider Notification of MedsCheck Services | 4976-47E | Must look exactly like the ministry form | Pharmacist |

The optional Patient Take-Home Summary (4974-47E) is left out.

### What each form collects

**Acknowledgement (one page).** Patient name and address, pharmacy name and address, patient or agent signature and date. The rest is fixed ministry text.

**Worksheet (three pages).**
- Patient: name, gender, date of birth, health card number, phone, address, email, date the acknowledgement was signed.
- Caregiver or agent: name, phone, email, notes.
- Primary care provider: name, designation, phone, fax, email.
- Known allergies and intolerances.
- Interview location (pharmacy or patient's home) and the pharmacy address.
- Lifestyle: tobacco, smoking cessation, recreational drugs, alcohol, exercise, other.
- Co-morbidities, and why the review is being done.
- Patient characteristics contributing to the need (18 checkboxes).
- Sources consulted (10 checkboxes).
- Current medication list: name, strength, dosage form, directions, indication, adherence issue, Rx/OTC/NHP, patient comments, pharmacist notes, comments for the MedsCheck record.
- Clinically relevant discontinued medications.
- Therapeutic issues identified: issue type, suggested therapy, action taken.
- Checklist for completeness (11 checkboxes).
- Plan for follow-up: providers to communicate with.
- Summary and goals.
- Prepared by: pharmacist name, OCP number, date and time of review.

**Personal Medication Record (one page, plus one per extra three medications).**
- Service type and location.
- Patient: name, date of birth, address, phone, email, date of interview.
- Caregiver or contact name.
- Primary care provider: name, phone, fax.
- Known allergies and intolerances, and a checkbox for "not taking any non-prescription products".
- Medication table with four columns: what I take (name, strength and form), why I take it, how I take it, comments.
- Pharmacy name and address, pharmacist name, pharmacy phone and fax, date completed, pharmacist signature.

**Notification to prescriber (one page).**
- Recipient: fax number, number of pages, email.
- Patient name, address, phone, date.
- One of two statements: no follow-up issues, or follow-up issues attached.
- Issues, pharmacist name, signature.

---

## 4. Current state of the code

- There is no MedsCheck code anywhere in the app. No match for `medscheck`, `medication review` or `medcheck` in `src/` or `docs/`.
- The dashboard (`src/app/page.tsx`) has two entry surfaces: `<AilmentGrid/>` and `<VaccinationEntry/>`. The vaccination flow is the pattern for a parallel workflow: a picker page at `/vaccinate`, a wizard under `src/components/vaccination/`, types in `src/types/index.ts`, and modules under `src/lib/vaccines/`.
- `loadPharmacyContext()` (`src/lib/pharmacy-context.ts`) returns the signed-in profile and pharmacy name. The `pharmacies` table holds name, address, city, province, postal code, phone and fax. The `profiles` table holds `full_name` and `provincial_license`.
- All documents today are built with `@react-pdf/renderer` through `downloadPdf()` (`src/lib/pdf-helpers.ts`). That library creates documents from scratch; it cannot write into an existing PDF.
- `PatientInfo` has no medication or allergy fields. They were removed on purpose as PMS-owned duplicates (spec `2026-06-23-stop-duplicating-pms-data-design.md`).
- No PHI host is wired up. Persistence is dormant behind `PHI_PERSIST_ENABLED`.

---

## 5. Approach

### Options considered

**A. Rebuild the four forms in `@react-pdf/renderer`.** Keeps the one-PDF-library rule. The result is a close copy, not the ministry form, and three of the four forms must look exactly like it.

**B. Flatten the ministry PDFs and draw values on top at measured positions.** The output is the ministry form. It needs Adobe Reader to flatten each form first, a second PDF library, and fixed boxes, so text that does not fit must be caught and the medication table cannot grow.

**C. Fill the ministry's own dynamic forms with data (chosen).** The ministry files are dynamic Adobe forms. Their values live in one XML data section inside the PDF. Writing that section fills the form, and Reader lays it out, including extra pages for long medication lists. No flattening, no coordinates, and the output is the ministry form itself.

**D. One combined PDF in the app's house style.** Shortest to build, but fails the "must look exactly" rule for three forms.

### Why C, and what was tested

The product owner asked whether the forms could be filled without flattening. A test was run on the Personal Medication Record with fake data and opened in Adobe Reader by the product owner:

- Text, date, phone and fax fields written into the data section rendered correctly.
- With five medications, the form put the medication table on a second page by itself.
- With three medications, the table stayed on the first page.
- The same write was then repeated with the JavaScript library the app will use (`pdf-lib`). The JavaScript-written file was checked by reading it back: its data section holds the new XML and every other section is byte-identical to the template. That file has not been opened in Reader.

### Trade-off accepted

A filled file is still a dynamic Adobe form. It opens correctly only in Adobe Reader or Acrobat. Mac Preview, phones and most fax-portal previews show only a "requires Adobe Reader" page. The pharmacist therefore prints from Reader, or saves a static copy from Reader, before filing or faxing. Four separate files are produced instead of one combined document, because combining them would require flattening.

---

## 6. Design

### 6.1 Flow

A `MedsCheckEntry` tile on the dashboard, beside the vaccination tile, links to `/medscheck`. That route renders a client-side `MedsCheckWizard` inside `AppShell`, with four steps:

| Step | Name | What happens |
|---|---|---|
| 1 | Patient | Patient details, caregiver (optional), primary care provider. An acknowledgement summary is shown and the pharmacist confirms the patient has agreed. Date of acknowledgement defaults to today |
| 2 | Medications | The medication table. Paste a PMS profile or type rows |
| 3 | Review notes | Allergies, then the Worksheet's review sections |
| 4 | Generate | Validation result, then one download per form |

Step order follows the guidebook: the acknowledgement comes before the review. The patient's actual signature goes on the form in Reader or on the printout (see §6.5).

The wizard holds its state in memory only. Leaving the route discards it. Back navigation keeps it. There is no save, no draft and no recall.

### 6.2 Prefilled and default values

Prefilled from the signed-in pharmacy and profile, on every form that has the field:

- Pharmacy name, address, phone and fax.
- Pharmacist name and licence number (the Worksheet's OCP number).
- Today's date for the review date, interview date and report completed date.
- Service type: "MedsCheck Annual".
- Interview location: pharmacy.

Nothing clinical is prefilled. Allergies, checkboxes, lifestyle fields and notes start empty or unticked. The app never ticks an attestation on the pharmacist's behalf.

### 6.3 Medications

One row per medication, with these fields:

| Field | Goes to |
|---|---|
| Name | Worksheet (name of drug or product); Record "what I take" |
| Strength | Worksheet (strength); Record "what I take" |
| Dosage form | Worksheet (dosage form); Record "what I take" |
| Directions | Worksheet (directions for use); Record "how I take it" |
| Indication | Worksheet (indication); Record "why I take it" |
| Adherence issue | Worksheet (yes or no) |
| Type | Worksheet (Rx, OTC or NHP) |
| Patient comments | Worksheet |
| Pharmacist notes | Worksheet |
| Comments for the Record | Worksheet (comments for MedsCheck record); Record "comments" |

On the Record, "what I take" is the name, strength and form joined with spaces.

**Entering rows.**
- Type a row and press Enter to add the next one.
- Or paste the PMS profile into one box. Each non-empty line becomes one row. If a line has tab-separated columns, each column fills a field in this order: name, strength, dosage form, directions. The pharmacist sees the rows before continuing and can edit or delete any of them.
- Every pasted line produces a row. Nothing is dropped. A line that does not look like a medication stays as a row with its text in the name field, for the pharmacist to fix or delete.

**Eligibility warning.** If the list has fewer than three rows marked as prescription, the wizard shows: "MedsCheck Annual requires three or more prescription medications for a chronic condition." The pharmacist confirms to continue. It does not block, because the count is a clinical judgement the pharmacist makes.

**Record row limit.** The Record has three fixed rows and repeats a fourth row for the rest. The app fills the first three medications into the fixed rows and writes one repeating row per remaining medication. Reader adds pages as needed.

### 6.4 Review notes

All sections come from the Worksheet. Each is shown with its ministry wording.

- **Allergies and intolerances:** free text.
- **Lifestyle:** tobacco (with cigarettes per day), smoking cessation, recreational drug use, alcohol, exercise, other. Each has a yes or no choice and a detail box.
- **Co-morbidities**, and **why this review is being done:** free text.
- **Patient characteristics** and **sources consulted:** checkboxes, all starting unticked.
- **Discontinued medications:** optional repeating rows (name, strength, form, previous directions, notes).
- **Therapeutic issues:** optional repeating rows (issue type from the ministry's list, condition not addressed, suggested therapy, action taken).
- **No therapeutic issues identified:** one toggle. When on, the issues section is hidden and the Notification form is set to "no follow-up issues have been identified". When off and issues exist, the Notification is set to "follow-up issues have been identified" and lists them.
- **Checklist for completeness:** eleven checkboxes, starting unticked.
- **Follow-up:** a checkbox for communicating with other providers, and optional provider rows (name, specialty). A provider row is written only when the pharmacist adds one. The primary care provider from step 1 is not written here, because this section means follow-up communication planned beyond the notification.
- **Summary and goals:** four free-text boxes.

Free-text boxes that belong to a "no" answer are left out of the output when the answer is "no".

### 6.5 Signatures

Every signature box on the four forms is a read-only text box in the ministry's template, not a handwriting field. Nothing in the form fills it. The app leaves all of them empty. The pharmacist signs in Reader with Fill & Sign, or by pen on the printout. The patient or agent does the same on the Acknowledgement.

The app's pharmacist e-signature (`src/lib/signature/`) is not used by this feature.

### 6.6 PDF generation

**Templates.** The four blank ministry PDFs are stored in `public/medscheck/` as `4975-47e.pdf`, `4967-47e.pdf`, `4968-47e.pdf` and `4976-47e.pdf`. They contain no patient data. Each is fetched only when the pharmacist reaches the generate step.

**Writing.** `src/lib/medscheck/fill.ts` loads a template with `pdf-lib`, builds the XML data section for that form, and replaces the form's existing data section with it. Nothing else in the file changes.

Rules for the data section, each learned from the test:
- No XML declaration at the start. It sits in the middle of the file and causes "xml processing instruction not at start of external entity" in Reader.
- Element names and nesting are taken from each form's template. Paths for the Record and the Worksheet are listed in Appendix A.
- Dates are written as `YYYY-MM-DD`.
- A dropdown is written as its displayed text, for example `MedsCheck Annual`.
- A checkbox is written as `1` (ticked) or `0`.
- A repeating row is one element per row.
- Every value is XML-escaped before it is written. A medication name or note containing `<` or `&` must not be able to break the form.

**Field maps.** `src/lib/medscheck/field-maps.ts` holds one map per form: the wizard field, the element path, and how to format the value. A completeness test (see §8) fails if a fillable field on a ministry form has no map entry and is not on the deliberate "left empty" list.

**Output.** Four downloads, in this order: Acknowledgement, Worksheet, Record, Notification. File names are `medscheck-1-acknowledgement.pdf`, `medscheck-2-worksheet.pdf`, `medscheck-3-record.pdf`, `medscheck-4-notification.pdf`. No patient identifier goes in a file name.

### 6.7 Validation and errors

**Generate is blocked, with the field named on screen, when any of these is missing:**
- Patient last name, first name, date of birth, address, phone.
- Primary care provider last name and fax number.
- Health card number (Worksheet only; the other forms do not have it).
- At least one medication with a name.
- Allergies: either text, or an explicit "no known allergies or intolerances" confirmation.
- Pharmacist name and licence number.

**Errors.**
- If a template fails to load, the generate step shows that the ministry forms could not be loaded and offers a retry. Nothing is generated partly.
- If the browser cannot write a file, the error names the form. The wizard state stays intact so the pharmacist can retry.
- XML is assembled from escaped values only. There is no code path that inserts raw text.

**Fail safe.** The app never fills a field with a guess. An empty optional field is written as empty and stays empty on the form.

### 6.8 Data, modules and files

- `src/types/index.ts`: a new `MedsCheckData` type and its sub-types. `PatientInfo` is not touched.
- `src/lib/medscheck/`:
  - `parse-medication-paste.ts`: pasted text to rows.
  - `field-maps.ts`: wizard field to form element, per form.
  - `build-datasets.ts`: `MedsCheckData` to the XML data section, per form.
  - `fill.ts`: template plus data section to a filled PDF.
  - `validate.ts`: the gate in §6.7.
- `src/components/medscheck/`: `medscheck-wizard.tsx` and one component per step.
- `src/app/medscheck/page.tsx`: the route.
- `src/components/medscheck-entry.tsx` and one line in `src/app/page.tsx`: the dashboard tile.
- `package.json`: `pdf-lib`.

### 6.9 Privacy and PHI

- All patient data stays in the browser. The PDFs are written on the client, as the existing wizards' PDFs are.
- The four templates are static public files with no patient data.
- No PHI is persisted, sent to a server, logged, or put in a URL or a file name.
- No value from the wizard is passed to `console`, to an analytics call or to the audit log.
- Health card number is collected because the Worksheet has the field. It is written to that form and nowhere else.

### 6.10 Project rule changes

Two `AGENTS.md` edits are part of this work:
1. The ban on `allergies` and `currentMeds` fields is narrowed to the minor-ailments `PatientInfo`. MedsCheck captures medications and allergies because a medication review is about them.
2. The rule "`@react-pdf/renderer` for all document output" gains one exception: the four MedsCheck ministry forms are filled with `pdf-lib`.

---

## 7. Accessibility and counter use

Follows `PRODUCT.md`: WCAG 2.1 AA, large touch targets, no colour-only state.

- Every step has one job and a visible step indicator, the same as the existing wizards.
- The medication table works by keyboard. Tab moves across a row, Enter adds a row, and each row has a labelled delete button.
- The eligibility warning is text with an icon, not colour alone.
- Validation errors are announced and linked to their field.

---

## 8. Testing

**Unit tests (vitest, in `src/__tests__/`):**
- `parse-medication-paste`: plain lines, tab-separated lines, blank lines, lines with `<` or `&`, very long lines.
- `build-datasets`: each form's XML for a fixture. Asserts escaping, date format, checkbox values, dropdown text, and row allocation on the Record (three fixed rows, then one repeating element each).
- `fill`: writing the data section produces a file whose data section is the new XML and whose other sections are byte-identical to the template. Asserts the data section has no XML declaration.
- `validate`: each blocking condition, and the eligibility warning threshold.
- `field-maps` completeness: every fillable element in each ministry template is either mapped or on the "left empty" list.
- No `console` output containing wizard values.

**Reader check (manual, by the product owner).** Dynamic Adobe forms cannot be displayed on the development machine. Before any real patient uses the feature, the product owner opens each of the four generated forms in Adobe Reader and confirms:
- Every written value appears in the right box.
- Read-only boxes that depend on a checkbox show their written values. This is unverified: on the Worksheet, many detail boxes are read-only until a checkbox is ticked in the form, and it is not yet known whether a written value shows.
- Long medication lists add pages.
- Printing produces a complete static copy.

If a read-only box does not show its written value, the fallback is that the app leaves the related checkbox for the pharmacist to tick in Reader, and the generate step lists those boxes.

**Gates.** `npm run lint`, `npm run typecheck`, `npm run test` and `npm run build` must pass.

---

## 9. Out of scope

- Other MedsCheck services: Follow-up, Diabetes, at Home, Long-Term Care.
- The Patient Take-Home Summary.
- Submitting the ODB claim or any billing.
- Sending the fax or letter to the prescriber.
- Combining the four forms into one PDF, or converting them to static PDFs.
- Filling the pharmacist's or patient's signature.
- Saving, recalling or persisting any part of a review.
- Interaction, allergy or appropriateness checking.
- French forms.
- Reading the medication list from the PMS directly.

---

## 10. Risks

| Risk | Handling |
|---|---|
| Ministry changes the forms or program | Templates are files in `public/medscheck/`. Replacing them and re-running the field-map completeness test shows what moved |
| A filled form does not open in a non-Adobe viewer | Stated on the generate step. The pharmacist prints or saves from Reader |
| Read-only Worksheet boxes ignore written values | Reader check in §8, with the fallback described there |
| Pasted PMS text parses badly | Every line becomes a row and the pharmacist reviews rows before continuing |
| Program rules in this spec are from 2016 | Stated in §2. The app does not bill |

---

## Appendix A: element paths

Paths are relative to `form1`. Each was read from the form's template. The complete maps are built at implementation and locked by the completeness test.

**Personal Medication Record (4968-47E)**
- `medsCheck`, `medsCheckName`, `medsChecktelephoneNo`, `medsCheckFaxNumber`, `medsCheckDate`
- `page1.location`
- `page1.patientInformation`: `lastName`, `firstName`, `dateOfBirth`, `telephoneNo`, `dateOfInterview`, `email`, and `address` with `UnitNo`, `StreetNo`, `StreetName`, `PoBox`, `City`, `Province`, `PostalCode`
- `page1.patientInformation.sourcesCaregiverOrContactName`: `lastName`, `firstName`, `telephoneNo`
- `page1.patientInformation.primaryCareProvider`: `lastName`, `firstName`, `telephoneNo`, `faxNumber`
- `page1.patientInformation.knownAllergiesAndIntolerances`: `allergies`, `patientNotTakingNonPrescriptionProducts`
- `page1.Table1`: fixed rows `Row1`, `Row2`, `Row3`, each with `Cell1` to `Cell4`; repeating row `Row8`, each with `Cell1` to `Cell4`
- Not fillable: `medsCheckSignature` (read-only, unbound), the pharmacy name and address box

**Pharmacists Worksheet (4967-47E)**, by page:
- `page1.patientInformation`: `medsCheck`, `lastName`, `firstName`, `gender`, `dateOfBirth`, `healthCardNumber`, `telephoneNo`, `email`, `datePatientSignedAcknowledgementForm`, and `patientAddress` with the address parts
- `page1.caregiverPatientsAgentInfo`: `lastName`, `firstName`, `telephoneNo`, `email`, `notes`
- `page1.primaryCareProvider`: `lastName`, `firstName`, `designation`, `telephoneNo`, `faxNumber`, `email`
- `page1.knownAllergiesAndIntolerances.allergies`
- `page1.interview.pharmacy`: `pharmacy` (checkbox) and `pharmacyName`, `streetNo`, `streetName`, `city`, `province`, `postalCode`, all read-only
- `page1.lifeStyleInformation`: `tobacco`, `cessation`, `recreational`, `alcohol`, `exerciseRegimen`, `other`
- `page1.comorbidities.comorbidities`, `page1.clinicalNeedForService`
- `page2.sourcesConsulted`: ten checkbox subforms
- `page2.currentMedication.medication`: repeating row with `nameOfProduct`, `strengthOfProduct`, `dosageForm`, `directionsForUse`, `indication`, `adherenceIssue` (`yes`, `no`), `rX`, `patientsComments`, `pharmacistNotes`, `commentsForMedsCheck`
- `page2.clinicallyRelevantMedications.medication`: repeating row with `nameOfProduct`, `notes`
- `page2.therapeuticIssuesNotAddressed`: repeating row `therapeuticIssue` with `symptomOrConditionNotAddressed`, `specify`, `suggestedTherapy`, `actionTaken`; and `notes`
- `page3.checklistOfCompleteness`: eleven checkbox subforms
- `page3.planForFollowUp`: `communicate`, repeating row `healthCareProvider1` with `lastName`, `firstName`, `specialty`
- `page3.summaryAndGoals`: `summaryOfTodaysDiscussion`, `patientGoals`, `whatIWillDo`, `listOfResources`, `otherFollowUp`
- `page3.preparedBy`: `pharmacistFullName`, `ocpNumber`, `dateOfMedsCheckReview`, `appointmentTimeOfMedsCheckReview`

**Acknowledgement (4975-47E) and Notification (4976-47E).** Their field lists are in §3. Their element names are read from the templates at implementation and recorded in `field-maps.ts`.
