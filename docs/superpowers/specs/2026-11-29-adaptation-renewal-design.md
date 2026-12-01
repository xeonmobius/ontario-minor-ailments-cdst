# Prescription Adaptation and Renewal — Design

**Date:** 2026-11-29
**Status:** Approved scope, pending spec review
**Scope:** Two parallel flows — one for renewals, one for adaptations

---

## 1. Purpose

Ontario pharmacists can adapt an existing prescription (change dose, dosage form, regimen or route) or renew one (continue therapy for continuity of care). Doing either makes the pharmacist the prescriber: they must assess the patient, obtain informed consent, issue a new prescription document carrying their own name and College number, document their rationale, and notify the original prescriber. Today the pharmacist does this by hand, outside the CDST.

This feature adds **two parallel flows** to the CDST — **Renew a prescription** and **Adapt a prescription** — each a guided form that captures what OCP requires, checks the College's hard limits, and produces the documents the pharmacist needs: a new prescription PDF and a prescriber notification PDF, both in the app's house style. The flows are separate so each screen has one job (a renewal is a continuity refill; an adaptation is a therapy change), but they share the same data model, the same rules, and most of the same steps.

**Success looks like:** the pharmacist completes an adaptation or renewal at the counter in a few minutes, with every OCP-required element captured and the two PDFs complete on the first pass.

**Non-goals.** This feature does not initiate new prescriptions for previously untreated conditions, transmit anything to a prescriber, persist anything, check interactions, or dispense. See §10.

---

## 2. Regulatory requirements this design implements

Sources: OCP's *Pharmacist Prescribing: Initiating, Adapting and Renewing Prescriptions* guideline (current version), its expanded-scope pages, *5 Key Questions and Answers About Adapting Prescriptions*, and *Renewing Prescriptions: Five Important Reminders for Pharmacists* (January 2025). Legal authority: *Pharmacy Act, 1991*, O. Reg. 256/24.

| Requirement | Source says | Where the app handles it |
|---|---|---|
| Who may do it | Pharmacists, interns and students under supervision, with sufficient knowledge and skill, in the patient's best interest | Professional judgement of the signed-in pharmacist; not machine-checkable. The app states this expectation at the start of the wizard |
| Possession of the original prescription | Must be in possession of the prescription, or obtain a copy from the dispensing pharmacy, verbal confirmation from a pharmacist there, or access to the medical record | Step 2: the pharmacist records the original prescription's details and selects which of the four permitted sources applies |
| Permitted adaptations | Dose, dosage form, regimen, route of administration | Step 4 (adaptation): original → new values for each changed element |
| Prohibited adaptations | Therapeutic substitution (changing the drug) is outside Ontario scope; route changes on controlled substances | The drug name comes from the original prescription and is not editable, so substitution is structurally impossible; the route field is disabled when the prescription is flagged as a controlled substance |
| Renewal quantity | Lesser of the original prescribed quantity (including authorized refills) or a 12-month supply | Step 4 (renewal): quantity and days-supply fields; validation blocks a days-supply over 365 and warns when the quantity exceeds what the original leaves |
| Controlled-substance renewals | Only within 2 years from the day the pharmacist received the prescription | Step 2 records the date the prescription was received; renewal validation blocks dates older than 2 years when CS is flagged |
| Informed consent | Must be obtained before prescribing | Step 4: a required confirmation, default unticked |
| Patient information before prescribing | Pharmacy profile, medical history, conditions, medications, allergies/intolerances, current symptoms, age/weight, pregnancy/lactation, labs, lifestyle factors; anything reasonable to identify drug therapy problems | Step 3: the elements relevant to a prescribing decision, entered by the pharmacist |
| Patient record documentation | Reference to or copy of the original prescription with the original prescriber's name and contact; rationale (assessment, guidelines consulted); labs considered; consent confirmed; follow-up and monitoring plan; date and method of prescriber notification | Captured across steps 2–5 and printed on the documents (§4.5) |
| Prescriber notification | Within a reasonable time; required for renewals, and for adaptations that are clinically significant or necessary to support the patient's care. If the primary care provider differs from the original prescriber, notify them too | Step 5: prescriber (and separate primary care provider, optional) contact details; the notification PDF records date and method. Fail-safe: the wizard always produces the notification; the pharmacist only chooses whether it must be faxed today |
| Patient notification at the counter | Advise the patient they are entitled to the prescription and may take it to any pharmacy; explain rationale and the monitoring/follow-up plan | Step 5: a required confirmation, default unticked, with the exact points to advise |
| Prescription document contents | Patient's name and address; drug name, strength, quantity; directions (dose, frequency, route, special instructions); pharmacist's name, address, phone, College registration number; date issued; refills if applicable | The prescription PDF (§4.4), prefilled from the pharmacy and profile |
| Retention | Patient-record documentation kept per record-keeping standards | The printed documents are filed in the patient chart; the app persists nothing |

**Currency caveat.** These reflect the OCP pages as fetched on 2026-11-29. The controlled-substance adaptation authority (permanently established 2026-10-01) is recent; if the College updates the guideline before implementation, §2 is what to re-check. The app does not submit claims, so fee or claim rules do not affect it.

---

## 3. Current state of the code

- There is no adaptation or renewal code. No match for `adapt`, `renew` in `src/`.
- The dashboard (`src/app/page.tsx`) has two visible clinical entries: the ailment grid and (behind `MEDSCHECK_READY = false`, on the MedsCheck branch) the MedsCheck tile. A third clinical workflow follows the same pattern.
- The minor-ailments wizard (`src/components/wizard/`) drives assessment → red flags → Rx selection → generate, and produces a combined PDF (prescription + doctor notification) with `@react-pdf/renderer`. Its red-flag gate is the model for hard stops.
- `PatientInfo` deliberately has no allergy, medication or pregnancy fields (PMS-owned; spec `2026-06-23-stop-duplicating-pms-data-design.md`). The MedsCheck work established the pattern for this: clinical fields live in their own `MedsCheckData` type, never in `PatientInfo`, and the workspace `AGENTS.md` wording was updated to name the exception. This feature follows the same pattern with its own data type.
- `reserveTxId()` (`src/lib/prescription-actions.ts`) reserves a transaction id for minor-ailments prescriptions. Adaptation prescriptions are a different document kind; they do not consume that id sequence.
- No PHI host is wired; persistence is dormant behind `PHI_PERSIST_ENABLED`. Everything stays in memory, like the MedsCheck wizard.
- The audit log records events per pharmacy; the MedsCheck work added the pattern of a feature-specific event type requiring a one-line database migration, plus an owner-facing Audit Log screen that renders event types into plain words.

---

## 4. Design

### 4.1 The two flows

Two dashboard tiles open two routes: **"Renew a prescription"** opens `/renew`, and **"Adapt a prescription"** opens `/adapt`. Each renders the same five-step wizard shape with the decision step dedicated to its own service type, so every screen has one job:

| Step | Renewal flow | Adaptation flow |
|---|---|---|
| 1 | Original prescription | Original prescription |
| 2 | Patient | Patient |
| 3 | Controlled substance | Controlled substance |
| 4 | Renewal decision | Adaptation decision |
| 5 | Notify and generate | Notify and generate |

Steps 1 to 3 and 5 are the same components in both flows. The service type is not chosen on screen — the flow the pharmacist opened *is* the service type, which removes one decision and one wrong-turn risk.

The order follows the guideline: know what you hold, know the patient, decide, then document and notify. State lives in memory only; leaving the route discards it.

### 4.2 Renewal flow

- Quantity to renew and days supply. Validation blocks a days supply above 365 (the 12-month limit) and warns when the quantity exceeds the original quantity including refills. A warning, not a block: the "lesser of" limit is the rule, but the app cannot know about dispensed quantities since the original was written, so the pharmacist confirms.
- For a controlled substance: the date received (step 1) must be within the last 2 years or Generate is blocked, naming the reason.
- Refills to authorize: optional.
- Continuity rationale: required free text (why continuing without a new assessment from the prescriber is safe — e.g. "stable chronic therapy, prescriber on leave").

### 4.3 Adaptation flow

- A change table with one row per element: dose, dosage form, regimen (frequency), route. Each row shows the original value from step 1 and takes the new value. At least one row must change or Generate is blocked.
- The route row is disabled when the drug is flagged as a controlled substance (its label explains why).
- The drug name is displayed but never editable: adapting means the same drug, so therapeutic substitution is structurally impossible.
- Rationale for the change: required free text (assessment, guidelines consulted). Labs or tests considered: optional text. Follow-up and monitoring plan: required free text (what to watch, when to follow up).
- Informed consent confirmation: required, default unticked.

### 4.4 The two PDFs

Both are `@react-pdf/renderer` documents in the app's house style, built with the same helpers as the minor-ailments combined PDF, and both carry the PMS-boundary disclaimer the workspace rules require.

**Prescription PDF** — a clean prescription document carrying every element OCP requires: patient name and address; drug name, strength, dosage form, quantity and days supply; full directions; refills; date issued; and the issuing pharmacist's name, address, phone and College registration number, prefilled from `pharmacies` and `profiles`. It is labelled at the top as an **Adapted Prescription** or **Renewed Prescription**, and names the original prescriber and the original prescription's date. The pharmacist signs it by pen; the signature line is left empty.

**Prescriber Notification PDF** — addresses the original prescriber (and the primary care provider if different, same layout, second copy): the patient, the original prescription, what was done (renewed quantity or the adaptation table), the rationale, the monitoring plan, the date, and a line stating when and how this notification is being delivered. It is a notification, not a request for action; no response is implied.

### 4.5 Validation summary

Generate is blocked, naming each failing field on screen, when any of these is missing or violated:

- Original prescription: drug name, original prescriber name and one contact (phone or fax), date written, and the source of the prescription information selected.
- Renewal: quantity and days supply within the limits of §4.2; continuity rationale; CS 2-year rule when flagged.
- Adaptation: at least one changed element, new directions, rationale, monitoring plan; route change blocked for CS.
- Both: informed consent confirmed; patient-advised confirmation confirmed; pharmacist name and College number present (from the profile).
- A blocked generate lists every failing item, as the minor-ailments wizard does.

### 4.6 Data, modules and files

- `src/types/index.ts`: an `AdaptationData` type (patient, original prescription, decision, notification, pharmacy/pharmacist context), shared by both flows. `PatientInfo` is untouched; allergy and medication fields live here, in the MedsCheck pattern.
- `src/lib/adaptation/`:
  - `rules.ts`: the College's hard limits as pure functions — renewal quantity and days-supply limits, CS route prohibition, CS 2-year renewal window, "at least one element changed".
  - `validate.ts`: the generate-time gate in §4.5, composed from `rules.ts` checks.
- `src/components/adaptation/`: `renewal-wizard.tsx` and `adaptation-wizard.tsx` (two thin shells that fix the service type), the shared steps `step-original.tsx`, `step-patient.tsx`, `step-controlled.tsx`, `step-notify.tsx`, and the two decision steps `step-renewal.tsx` and `step-adaptation.tsx`, plus `fields.tsx` for the shared field components.
- `src/app/renew/page.tsx` and `src/app/adapt/page.tsx`: the two routes, each loading pharmacy and profile exactly as `/assess` does.
- `src/components/adaptation-entry.tsx`: two dashboard tiles, `RenewalEntry` and `AdaptationEntry`, linked to `/renew` and `/adapt`.
- `src/components/adaptation/adaptation-prescription-pdf.tsx` and `adaptation-notification-pdf.tsx`: the two documents (§4.4).
- `src/lib/adaptation-actions.ts`: one audit write per generation, in the MedsCheck pattern (event `adaptation.performed`, carrying service type and whether prescriber notification is required — no patient data).
- `supabase/migrations/…_audit_event_type_adaptation.sql`: one line, added to `APPLY-ALL.sql`, run by the product owner.
- Workspace `AGENTS.md`: the PMS-field exception wording gains adaptation alongside MedsCheck.

### 4.7 Privacy

Identical to the MedsCheck pattern: everything client-side, nothing persisted, nothing logged except the one non-PHI audit event, nothing patient-identifying in file names or URLs.

---

## 5. Approach considered and rejected

**One wizard with a branch** (the original design). The product owner chose **two separate flows** instead: a renewal and an adaptation are different transactions with different decision screens, and two tiles make the choice at the dashboard rather than inside a wizard. The flows share the data model, the rules, the validation and four of the five steps, so the cost is one extra thin shell.

**Reusing the minor-ailments wizard.** The existing four-step wizard is shaped around red flags and an `Ailment` catalog; adaptation has no red-flag gate, no catalog, and a different decision shape (renew or change, not select an Rx option). Forcing it in would corrupt both semantics, the same reason MedsCheck got a parallel wizard. Rejected.

**A ministry-form replica (the MedsCheck approach).** There is no ministry form for adaptations; the prescription is the pharmacist's own document. House-style PDFs are correct here. Rejected as unnecessary.

**Blocking controlled substances outright in v1.** The authority exists; the College's extra rules are few and machine-checkable. Flagging the rules is fail-safe without withholding a lawful service. Rejected a hard block.

---

## 6. Accessibility and counter use

Follows `PRODUCT.md`: WCAG 2.1 AA, large targets, no colour-only state, one job per step. The adaptation change table is keyboard-navigable with labelled inputs. Validation errors are announced and linked to their fields. The CS warnings are text with an icon, never colour alone.

---

## 7. Testing

- **Unit (vitest):** `rules.ts` — renewal quantity and days-supply limits at the boundary (365 and 366 days; quantity equal to and one above the original total), CS route prohibition, CS 2-year window at the boundary (exactly 2 years passes, a day over fails), "no element changed" rejection. `validate.ts` — each blocking condition, and the missing-fields list naming everything at once.
- **Components:** both wizards' gates (Next disabled until the step's requirements are met), the route field disabled for CS, the change table, and both PDFs rendering with every OCP-required element present.
- **No console output containing wizard values.**
- **Gates:** `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` all pass.
- **Owner check (manual):** one filled prescription and notification compared by eye against the OCP prescription-contents list before clinical use.

---

## 8. Risks

| Risk | Handling |
|---|---|
| The College tightens the guideline (e.g. quantity limits change) | The limits live in one module (`rules.ts`) with the values in named constants and the source noted in a comment |
| The pharmacist renews beyond what was actually left on the prescription | Warned, not blocked; the confirmation records the pharmacist's judgement, which is where the College places it |
| A patient's allergy information is stale because the PMS is not consulted | The disclaimer on both PDFs states that allergy and interaction screening happens in the PMS |
| Notification never reaches the prescriber | The notification PDF records the intended method; delivery itself is out of scope (§10), as with the minor-ailments referral today |

---

## 9. Out of scope

- Initiating therapy for previously untreated conditions.
- Therapeutic substitution (outside Ontario scope; structurally impossible here).
- Transmitting the notification (e-fax exists for referrals as a separate feature; wiring it here is a later step).
- Prescribing fees or claims.
- Persistence, drafts, or recall of an adaptation.
- Interaction or allergy checking.
- Intern or student co-signature workflows (the guideline permits them; documenting the supervising pharmacist is done on paper for now).

---

## 10. Decisions taken by the product owner (2026-11-29)

1. **Two flows**: separate Renewal and Adaptation wizards and routes, sharing the data model, rules, validation and the non-decision steps.
2. **Pen signature**: the prescription PDF prints the pharmacist's name and College number for a pen signature; the e-signature credential is not used here.
3. **Notification**: the notification PDF always prints both copies — one addressed to the original prescriber, one to the primary care provider — with the PCP block left for hand entry when no PCP is named in the app.
