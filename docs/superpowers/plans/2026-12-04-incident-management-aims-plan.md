# Pharmacy Incident Management System (OCP AIMS) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Phase 1 of an OCP AIMS-compliant Incident Management System under `/incidents` — covering 15-field medication incident & near-miss recording, CQI action plans, quarterly CQI meetings (with printable PDF), biennial Safety Self-Assessments (ISMP MSSA & Pharmapod PSSA), role-based access (pharmacists, technicians, relief attribution), PHIPA audit attribution, and full pharmacy offboarding export — while structurally separating local-only fields from anonymous export fields for Phase 2 ISMP Canada NIDR integration.

**Architecture:** Server-rendered Next.js App Router pages inside `AppShell` (top-level `/incidents` tabs) and `PageShell` (inner forms/details), backed by Supabase Postgres with strict `pharmacy_id` RLS, separate `public.incidents` and `public.incident_local_details` tables, append-only `audit.log` entries via `logAuditEvent`, and `@react-pdf/renderer` for quarterly CQI meeting summaries.

**Tech Stack:** Next.js 16.2.6, React 19, TypeScript, Supabase (`@supabase/ssr`, Postgres RLS), `@react-pdf/renderer`, existing `src/components/ui/*`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-04-incident-management-aims-design.md`

## Global Constraints

- Work from `cdst-app/`.
- **15-field AIMS rule:** All 15 fields are required for `incident`. For `near_miss`, field 12 (`degreeOfHarm`) MUST be omitted in the UI and `NULL` in the DB.
- **Schema separation:** Local-only operational fields (`status`, `internalNotes`, `staffDebriefNotes`, relief attribution, `localReferenceCode`) live exclusively in `public.incident_local_details`, never in `public.incidents`.
- **PHIPA & Audit:** Every create, update, and export writes a non-PHI `audit.log` event (`actor_id`, `pharmacy_id`, timestamp, sanitized metadata). Never store patient names or identifiers in `audit.log` metadata, URLs, or export filenames.
- **UI components:** `src/components/ui/button.tsx` uses `@base-ui/react/button` (no `asChild`; use `render={<Link href="..." />}` or `buttonVariants`).
- **Gates before completion:** `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` must pass.

## Review Focus

1. `near_miss` validation rejects non-null `degreeOfHarm` and `incident` validation requires `degreeOfHarm`. Pinned in Task 1 & Task 2.
2. `associatedFactors` rejects `none_of_the_above` combined with any other factor. Pinned in Task 1.
3. `patientDob` OR `patientAgeRange` rule: missing both fails, providing either passes. Pinned in Task 1.
4. Anonymous export projection (`toNidrAnonymousRecord`) never includes `pharmacyId`, `createdBy`, `updatedBy`, `patientDob`, or any `incident_local_details` field. Pinned in Task 8 & Task 9.
5. Relief staff attribution records `isReliefEntry` + relief details in `incident_local_details` while still logging authenticated `actor_id` in `audit.log` and `incident_revisions`. Pinned in Task 3.

---

### Task 1: Types, AIMS Vocabularies, PHI Warning, and 15-Field Validation

**Files:**
- Create: `src/types/incidents.ts`
- Modify: `src/types/index.ts` (re-export `incidents.ts` and extend `PharmacyMemberRole` with `"technician" | "relief"`)
- Create: `src/lib/incidents/constants.ts`, `src/lib/incidents/validate.ts`, `src/lib/incidents/phi-warning.ts`
- Test: `src/__tests__/incident-validate.test.ts`

**Interfaces:**
- Produces in `src/types/incidents.ts`:
  - `IncidentEventKind = "incident" | "near_miss"`
  - `IncidentType = "wrong_drug" | "wrong_strength" | "wrong_dose" | "wrong_patient" | "wrong_quantity" | "dtp"`
  - `DiscoveredByRole = "pharmacist" | "technician" | "patient" | "other"`
  - `PrescriberRole = "physician" | "pharmacist" | "nurse_practitioner" | "other" | "not_applicable"`
  - `MedicationStage = "prescribing" | "order_entry" | "clinical_check" | "filling" | "final_check" | "counselling"`
  - `AssociatedFactor = "central_fill" | "compliance_packaging" | "compounded_medication" | "injection_by_pharmacy_professional" | "transition_of_care" | "none_of_the_above"`
  - `DegreeOfHarm = "no_harm" | "mild_harm" | "moderate_harm" | "severe_harm" | "death"`
  - `PatientAgeRange`, `PatientGender`, `RouteOfAdministration`, `IncidentMedication`, `ContributingFactors`
  - `IncidentCoreInput`, `IncidentLocalDetailsInput`, `IncidentRecord`, `CqiActionPlan`, `CqiMeeting`, `SafetySelfAssessment`
- Produces in `src/lib/incidents/validate.ts`:
  - `validateIncident(input: IncidentCoreInput): Array<{ field: string; message: string }>`
- Produces in `src/lib/incidents/phi-warning.ts`:
  - `detectPotentialPhi(text: string): string[]` (warns on 10-digit OHIP pattern, phone numbers, email addresses)

- [ ] **Step 1: Write failing validation & PHI warning tests** in `src/__tests__/incident-validate.test.ts` covering:
  - Complete `incident` passes with `[]`.
  - Complete `near_miss` with `degreeOfHarm: null` passes with `[]`.
  - `incident` missing `degreeOfHarm` fails on `"degreeOfHarm"`.
  - `near_miss` with non-null `degreeOfHarm` fails on `"degreeOfHarm"`.
  - Missing both `patientDob` and `patientAgeRange` fails; providing either passes.
  - `associatedFactors` with `["none_of_the_above", "central_fill"]` fails.
  - `detectPotentialPhi` flags OHIP-like 10-digit strings, phone numbers, and emails without blocking submission.
- [ ] **Step 2: Run test to verify it fails:** `npx vitest run src/__tests__/incident-validate.test.ts`
- [ ] **Step 3: Implement `src/types/incidents.ts`, `constants.ts`, `validate.ts`, and `phi-warning.ts`.**
- [ ] **Step 4: Run test to verify it passes:** `npx vitest run src/__tests__/incident-validate.test.ts`
- [ ] **Step 5: Commit:** `feat(incidents): AIMS 15-field types, vocabularies, and validation`

---

### Task 2: Database Migration, RLS Policies, Roles & Audit Event Types

**Files:**
- Create: `supabase/migrations/202612041000_incident_management_aims.sql`
- Modify: `supabase/migrations/APPLY-ALL.sql`
- Modify: `src/types/index.ts`, `src/lib/audit-actions.ts`, `src/lib/audit-sanitize.ts`, `src/lib/audit-view.ts`
- Test: `src/__tests__/audit-view.test.ts`

**Database Objects:**
- Extend `pharmacy_members.role` constraint (if present) / `PharmacyMemberRole` to allow `"owner" | "pharmacist" | "technician" | "relief"`.
- Create all 8 Phase 1 tables with `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`, `pharmacy_id` indexes (plus FK indexes on join tables), and `TO authenticated` policies using `(SELECT auth.uid())` against `public.pharmacy_members` (`is_active = true`), with no `anon` policies and no `DELETE` policies on clinical records:
  - `public.incidents` (including `anonymous_export_id UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE`, `schema_version INTEGER NOT NULL DEFAULT 1`, and `CHECK` constraints for `patient_dob IS NOT NULL OR patient_age_range IS NOT NULL`, `event_kind`/`degree_of_harm` rule, and `array_length(stages_involved, 1) >= 1`)
  - `public.incident_local_details` (1:1 FK to `public.incidents` `ON DELETE CASCADE`)
  - `public.incident_revisions` (append-only RLS: `SELECT` and `INSERT` only; no `UPDATE` or `DELETE`)
  - `public.cqi_action_plans` + `public.cqi_action_plan_incidents`
  - `public.cqi_meetings` + `public.cqi_meeting_incidents`
  - `public.safety_self_assessments`
- Add `audit.event_type` values: `'incident.created'`, `'incident.updated'`, `'cqi_plan.created'`, `'cqi_plan.updated'`, `'cqi_meeting.recorded'`, `'ssa.recorded'`, `'incident.export_requested'`.
- Register allowed non-PHI metadata keys in `ALLOWED_METADATA_KEYS` (`src/lib/audit-sanitize.ts`), add human-readable labels in `src/lib/audit-view.ts`, and add `"clinical"` category mappings in `src/lib/audit-actions.ts`.

- [ ] **Step 1: Update `src/__tests__/audit-view.test.ts`** to expect titles for the new AIMS audit event types.
- [ ] **Step 2: Run test to verify it fails:** `npx vitest run src/__tests__/audit-view.test.ts`
- [ ] **Step 3: Write the migration SQL, append to `APPLY-ALL.sql`, and update `audit-sanitize.ts`, `audit-actions.ts`, and `audit-view.ts`.**
- [ ] **Step 4: Run test to verify it passes:** `npx vitest run src/__tests__/audit-view.test.ts`
- [ ] **Step 5: Commit:** `feat(incidents): database schema, RLS policies, and audit events`

---

### Task 3: Incident Repository & Server Actions (with Relief Attribution)

**Files:**
- Create: `src/lib/incidents/queries.ts`, `src/lib/incidents/actions.ts`
- Test: `src/__tests__/incident-actions.test.ts`

**Interfaces:**
- `listIncidents(filters?)`: returns pharmacy-scoped incidents joined with `incident_local_details` for the active pharmacy.
- `getIncidentById(id)`: returns single incident + local details + revisions + linked CQI plans.
- `createIncidentAction(core, local)`: validates via `validateIncident`, verifies active pharmacy membership (`owner | pharmacist | technician | relief`), inserts `incidents`, `incident_local_details`, `incident_revisions`, and calls `logAuditEvent("incident.created", { eventKind, incidentType, isReliefEntry }, "incident", id)`.
- `updateIncidentAction(id, core, local)`: updates both tables, records `changed_fields` in `incident_revisions`, and calls `logAuditEvent("incident.updated", ...)`.

- [ ] **Step 1: Write failing unit tests** in `src/__tests__/incident-actions.test.ts` (mocking `@/lib/supabase/server`, `@/lib/auth-guards`, and `@/lib/audit-actions`):
  - Rejects invalid `incident` missing `degreeOfHarm` without writing to DB.
  - Persists `incidents` and `incident_local_details` separately and logs `incident.created` with no PHI.
  - Records relief attribution (`isReliefEntry: true`, `reliefStaffName`, `reliefStaffRole`) in `incident_local_details` while logging authenticated `actor_id`.
- [ ] **Step 2: Run test to verify it fails:** `npx vitest run src/__tests__/incident-actions.test.ts`
- [ ] **Step 3: Implement `src/lib/incidents/queries.ts` and `src/lib/incidents/actions.ts`.**
- [ ] **Step 4: Run test to verify it passes:** `npx vitest run src/__tests__/incident-actions.test.ts`
- [ ] **Step 5: Commit:** `feat(incidents): server actions and queries for incidents and near misses`

---

### Task 4: Incident Reporting Hub & Incident/Near-Miss Form UI

**Files:**
- Create: `src/components/incidents/incident-nav.tsx`, `src/components/incidents/incident-list.tsx`, `src/components/incidents/incident-form.tsx`
- Modify: `src/app/incidents/page.tsx`
- Create: `src/app/incidents/new/page.tsx`, `src/app/incidents/[id]/page.tsx`
- Test: `src/__tests__/incident-form.test.tsx`
- Update: `src/__tests__/incidents-page.test.tsx`

**Behavior:**
- `IncidentNav`: horizontal sub-navigation on `/incidents*` top-level pages (`Events`, `CQI Action Plans`, `Quarterly Meetings`, `Safety Self-Assessments`).
- `/incidents` (`AppShell`): filters (`All`, `Incidents`, `Near Misses`, `Open`, `Closed`), table/cards of recorded events, `+ Record Event` link to `/incidents/new`, and owner-only `Export All Records` menu.
- `IncidentForm` (`/incidents/new` & `/incidents/[id]` inside `PageShell`):
  - Event kind selector (`Medication Incident` vs. `Near Miss`).
  - All 15 fields with clear labels; Field 12 (`Degree of harm`) is rendered only when `eventKind === "incident"`.
  - Prominent non-PHI banner above `Description` + live `detectPotentialPhi` warning alert.
  - Multi-medication repeater (`Drug name`, `Strength`, `DIN`).
  - Mutually exclusive `None of the above` handling in `Associated factors`.
  - Collapsible/inline `Local-Only & Relief Staff Attribution` section (`Status`, `Internal notes`, `Staff debrief notes`, `Relief staff entry` toggle + fields).

- [ ] **Step 1: Write failing component tests** in `src/__tests__/incident-form.test.tsx` verifying:
  - Field 12 (`Degree of harm`) appears for `Medication Incident` and disappears for `Near Miss`.
  - Typing an OHIP-like 10-digit number or email in `Description` displays the PHI warning.
  - Selecting `None of the above` clears other associated factors.
- [ ] **Step 2: Run test to verify it fails:** `npx vitest run src/__tests__/incident-form.test.tsx`
- [ ] **Step 3: Implement `incident-nav.tsx`, `incident-list.tsx`, `incident-form.tsx`, and the `/incidents`, `/incidents/new`, `/incidents/[id]` pages; update `incidents-page.test.tsx`.**
- [ ] **Step 4: Run tests:** `npx vitest run src/__tests__/incident-form.test.tsx src/__tests__/incidents-page.test.tsx`
- [ ] **Step 5: Commit:** `feat(incidents): incident & near-miss hub, form, and detail pages`

---

### Task 5: CQI Action Plans (Backend & UI)

**Files:**
- Create: `src/lib/incidents/cqi-actions.ts`, `src/components/incidents/cqi-plan-form.tsx`, `src/components/incidents/cqi-plan-list.tsx`, `src/app/incidents/cqi/page.tsx`
- Test: `src/__tests__/cqi-actions.test.ts`

**Behavior:**
- Create, assign (to any active pharmacy member), update status (`open` → `in_progress` → `completed` → `verified`), set due date, link to one or more incidents/near misses or an SSA, and log `cqi_plan.created` / `cqi_plan.updated`.
- Highlight overdue open/in-progress plans with an accessible text + icon badge.

- [ ] **Step 1: Write failing tests** in `src/__tests__/cqi-actions.test.ts`.
- [ ] **Step 2: Run test to verify it fails:** `npx vitest run src/__tests__/cqi-actions.test.ts`
- [ ] **Step 3: Implement `cqi-actions.ts`, UI components, and `/incidents/cqi/page.tsx`.**
- [ ] **Step 4: Run test to verify it passes:** `npx vitest run src/__tests__/cqi-actions.test.ts`
- [ ] **Step 5: Commit:** `feat(incidents): CQI action plans tracking`

---

### Task 6: Quarterly CQI Meetings & Printable PDF Summary

**Files:**
- Create: `src/lib/incidents/meeting-actions.ts`, `src/components/incidents/meeting-form.tsx`, `src/components/incidents/meeting-pdf.tsx`, `src/app/incidents/meetings/page.tsx`, `src/app/incidents/meetings/new/page.tsx`, `src/app/incidents/meetings/[id]/page.tsx`
- Test: `src/__tests__/meeting-actions.test.ts`, `src/__tests__/meeting-pdf.test.tsx`

**Behavior:**
- Record `meetingDate`, `quarter` (`YYYY-Q1`..`Q4`), `attendees` (pharmacy members + free-text relief/guests), `reviewedIncidentIds`, `notes`, and `actionItems`.
- Logs `cqi_meeting.recorded` in `audit.log`.
- `<CqiMeetingPdf />` renders a house-style `@react-pdf/renderer` summary containing pharmacy name, quarter, date, attendees, reviewed event summaries (non-PHI), discussion notes, and action items for OCP inspection.

- [ ] **Step 1: Write failing tests** in `src/__tests__/meeting-actions.test.ts` and `src/__tests__/meeting-pdf.test.tsx`.
- [ ] **Step 2: Run tests to verify failure:** `npx vitest run src/__tests__/meeting-actions.test.ts src/__tests__/meeting-pdf.test.tsx`
- [ ] **Step 3: Implement meeting actions, form, PDF component, and `/incidents/meetings*` pages.**
- [ ] **Step 4: Run tests to verify pass:** `npx vitest run src/__tests__/meeting-actions.test.ts src/__tests__/meeting-pdf.test.tsx`
- [ ] **Step 5: Commit:** `feat(incidents): quarterly CQI meetings and printable PDF summary`

---

### Task 7: Biennial Safety Self-Assessments (ISMP MSSA & Pharmapod PSSA)

**Files:**
- Create: `src/lib/incidents/ssa-actions.ts`, `src/components/incidents/ssa-tracker.tsx`, `src/app/incidents/ssa/page.tsx`
- Test: `src/__tests__/ssa-actions.test.ts`

**Behavior:**
- Supports `tool: "ismp_mssa" | "pharmapod_pssa"`.
- Automatically computes `nextDueDate` = `completedDate + 2 years` (editable if needed).
- Displays status banner (`Up to date`, `Due within 60 days`, `Overdue`) and links follow-up gaps to CQI action plans.
- Logs `ssa.recorded` in `audit.log`.

- [ ] **Step 1: Write failing tests** in `src/__tests__/ssa-actions.test.ts` (including 2-year due-date calculation and status classification).
- [ ] **Step 2: Run test to verify it fails:** `npx vitest run src/__tests__/ssa-actions.test.ts`
- [ ] **Step 3: Implement `ssa-actions.ts`, `ssa-tracker.tsx`, and `/incidents/ssa/page.tsx`.**
- [ ] **Step 4: Run test to verify it passes:** `npx vitest run src/__tests__/ssa-actions.test.ts`
- [ ] **Step 5: Commit:** `feat(incidents): biennial Safety Self-Assessment tracker`

---

### Task 8: Team Role Invitations & Pharmacy Offboarding Export

**Files:**
- Modify: `src/app/settings/team/invite-form.tsx` (allow inviting `pharmacist`, `technician`, and optional `relief` roles; enforce role checks in `src/lib/pharmacy-actions.ts` / invite acceptance)
- Create: `src/lib/incidents/export.ts`, `src/app/api/incidents/export/route.ts`
- Test: `src/__tests__/incident-export.test.ts`

**Behavior:**
- `GET /api/incidents/export?format=json|csv`:
  - Authenticated + `requireRole("owner")` check (returns 403 for non-owners).
  - Exports all pharmacy AIMS tables (`incidents`, `incident_local_details`, `incident_revisions`, `cqi_action_plans`, `cqi_meetings`, `safety_self_assessments`) as downloadable JSON or CSV.
  - Logs `incident.export_requested` in `audit.log`.
- `toNidrAnonymousRecord(incident)` in `src/lib/incidents/export.ts` (Phase 2 serializer foundation):
  - Pure function projecting only the anonymous 15-field NIDR payload using `anonymousExportId` as the external identifier (converting `patientDob` → `patientAgeRange`, omitting `id`, `pharmacyId`, `createdBy`, `updatedBy`, and all `incident_local_details`).

- [ ] **Step 1: Write failing tests** in `src/__tests__/incident-export.test.ts` verifying:
  - Non-owner receives 403 from export route.
  - JSON and CSV exports include all pharmacy records.
  - `toNidrAnonymousRecord` strips `pharmacyId`, `createdBy`, `updatedBy`, `patientDob`, and any local-only fields.
- [ ] **Step 2: Run test to verify it fails:** `npx vitest run src/__tests__/incident-export.test.ts`
- [ ] **Step 3: Implement `export.ts`, `/api/incidents/export/route.ts`, and update `invite-form.tsx`.**
- [ ] **Step 4: Run test to verify it passes:** `npx vitest run src/__tests__/incident-export.test.ts`
- [ ] **Step 5: Commit:** `feat(incidents): technician/relief roles and offboarding export`

---

### Task 9: Final Verification & Phase 2 Readiness Check

- [ ] **Step 1: Run full verification gates:**
  ```bash
  npm run lint && npm run typecheck && npm run test && npm run build
  ```
- [ ] **Step 2: Phase 2 Readiness Checklist (when external gates are cleared):**
  - [ ] OCP platform demo completed (`AIMS@ocpinfo.com`)
  - [ ] ISMP Canada DSPA signed (official NIDR Data Dictionary & Technical Upload Spec received)
  - [ ] Implement `src/lib/incidents/nidr-mapper.ts` (internal slugs → canonical NIDR codes) and pass ISMP Canada NIDR technical upload tests in sandbox
  - [ ] Add Phase 2 migration (`nidr_enrolment`, `nidr_export_batches`, `nidr_export_items` with RLS enabled), daily cron/Edge Function calling `toNidrAnonymousRecord` + `nidr-mapper`, automatic retry worker, and aggregate OCP/NIDR reporting views
  - [ ] Activate `daily_export_enabled = true` per pharmacy as Designated Managers sign their DSA with ISMP Canada
