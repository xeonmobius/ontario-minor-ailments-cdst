# Pharmacy Incident Management System (OCP AIMS) — Design

**Date:** 2026-12-04
**Status:** Proposed spec, pending review
**Scope:** Phase 1 (OCP AIMS Core Platform); Phase 2 (ISMP Canada NIDR Integration — Deferred)

---

## 1. Purpose & Phasing

Ontario community pharmacies must comply with the Ontario College of Pharmacists (OCP) **Assurance and Improvement in Medication Safety (AIMS) Program**. AIMS requires pharmacies to record medication incidents and near misses with standardized data elements, perform cause analysis, create and track Continuous Quality Improvement (CQI) action plans, hold and document quarterly CQI meetings, and complete biennial Safety Self-Assessments (SSA).

This feature adds an **OCP AIMS-compliant Incident Management System** under the `/incidents` workspace (already surfaced in the left navigation sidebar via `src/components/app-sidebar.tsx`).

- **Phase 1 (Core Platform):** Full incident and near-miss capture (15-field AIMS/NIDR schema), CQI action plan tracking, quarterly CQI meeting records (with printable PDF summaries), biennial SSA tracking (ISMP Canada MSSA and Pharmapod PSSA), role-based access control for pharmacists, pharmacy technicians, and relief staff, PHIPA-aligned audit attribution, structural separation between local-only fields and anonymous export fields, and full pharmacy offboarding data export.
- **Phase 2 (NIDR Integration — Deferred):** Automated daily anonymous export to the ISMP Canada National Incident Data Repository (NIDR), pre-export validation, retry/error logging, aggregate non-pharmacy-specific reporting for OCP and NIDR, OCP enrolment verification, NIDR Portal / DSA tracking, and external certification gates (OCP demo, ISMP Canada DSPA, NIDR technical upload tests).

**Success looks like:** A pharmacy team records an incident or near miss at the counter in under three minutes with all required AIMS fields validated, links it to a CQI action plan, reviews the quarter's events in a documented CQI meeting, tracks its biennial SSA due date, and maintains a complete, audit-attributed record ready for OCP inspection and Phase 2 NIDR export.

**Non-goals (Phase 1):** Live submission to ISMP Canada NIDR (deferred to Phase 2), automated PMS dispensing-history ingestion, or automated fax/OCR intake.

---

## 2. Regulatory & Compliance Requirements Matrix

Sources: OCP AIMS Program Standards and Core Elements, *Personal Health Information Protection Act, 2004* (PHIPA), and ISMP Canada NIDR Community Pharmacy Data Standards.

| Requirement | Rule / Standard | Where the app enforces it |
|---|---|---|
| Incident vs. near-miss 15-field schema | Record all 15 required fields for medication incidents; record the same fields for near misses but omit field 12 (Degree of harm) | `public.incidents` schema + `validateIncident()` (`src/lib/incidents/validate.ts`); UI dynamically omits Degree of harm when `eventKind === "near_miss"` |
| Cause analysis & CQI action plans | Document contributing factors and create, assign, and track CQI action plans | `contributing_factors` + `actions_taken` on every event; `public.cqi_action_plans` linked to incidents, meetings, and SSAs |
| Quarterly CQI meetings | Record quarterly meetings with attendees, notes, reviewed events, and action items | `public.cqi_meetings` + `cqi_meeting_incidents` + printable `@react-pdf/renderer` meeting summary |
| Biennial Safety Self-Assessments | Track SSA completion every 2 years; support ISMP Canada MSSA and Pharmapod PSSA | `public.safety_self_assessments` (`tool`: `ismp_mssa` \| `pharmapod_pssa`), automatic `next_due_date` (+2 years), overdue alerts |
| Individual accounts (primary staff) | Require individual user accounts for registered pharmacists and pharmacy technicians at their primary pharmacy | `PharmacyMemberRole` extended to include `"technician"`; Supabase Auth + `pharmacy_members` per-user accounts |
| Relief staff attribution | Do not require primary-site accounts for relief staff, while recording audit attribution for all actions | Supported via optional `"relief"` role OR delegated relief attribution (`is_relief_entry`, `relief_staff_name`, `relief_staff_role`, `relief_staff_license`) alongside authenticated `actor_id` in `audit.log` |
| Location & role access restriction | Restrict data access by pharmacy location and user role | Postgres Row-Level Security (RLS) on every AIMS table scoped to `pharmacy_id` via active `pharmacy_members` (`auth.uid()`) + server-side role guards |
| Audit trail | Log user ID and timestamp for every record creation and edit | `created_by`/`updated_by` + `created_at`/`updated_at` columns, `public.incident_revisions` history, and `audit.log` entries |
| Encryption & PHIPA | Encrypt all data in transit and at rest; minimize unnecessary PHI | TLS 1.2+ in transit, AES-256 at rest (Supabase Postgres in `ca-central-1`), prominent no-PHI-identifiers warning on free-text description + client-side heuristic check |
| Local vs. anonymous export separation | Separate local-only operational fields from anonymous NIDR export fields | Separate `public.incident_local_details` table (1:1 FK) from `public.incidents`; Phase 2 export reads only an anonymous projection of `public.incidents` |
| Pharmacy offboarding export | Export all pharmacy records in a standard format if a pharmacy leaves the platform | Owner-only `GET /api/incidents/export?format=json\|csv` exporting incidents, local details, CQI plans, meetings, and SSAs |

---

## 3. Current State of the Code

- **Navigation & Shell:** `src/components/app-sidebar.tsx` and `src/components/app-shell.tsx` provide the left navigation sidebar with **Assessments & Prescribing** (`/assess`) and **Incident Reporting** (`/incidents`). Inner workflows use `src/components/page-shell.tsx` with `BackButton`.
- **Placeholder Route:** `src/app/incidents/page.tsx` currently renders a "Coming soon" placeholder card inside `AppShell`, protected by `loadPharmacyContext()` (`src/lib/pharmacy-context.ts`).
- **Auth, Roles & Subscription Gate:**
  - `src/lib/supabase/proxy.ts` gates `/incidents` (and `/incidents/*`) behind authenticated session + `pharmacies.subscription_tier === "pro"`.
  - `src/lib/auth-guards.ts` provides `requireAuth()` and `requireRole(...roles)`.
  - `src/types/index.ts` currently defines `PharmacyMemberRole = "owner" | "pharmacist"`. Phase 1 extends this to `"owner" | "pharmacist" | "technician" | "relief"`.
- **Audit Log:** `src/lib/audit-actions.ts` (`logAuditEvent`), `src/lib/audit-sanitize.ts`, `src/lib/audit-view.ts`, and `audit.event_type` in `supabase/migrations/APPLY-ALL.sql` enforce an append-only per-pharmacy audit log with strict non-PHI metadata allowlists.
- **PDF Generation:** `@react-pdf/renderer` is already used across minor ailments, vaccinations, and adaptations (`src/components/pdf/pdf-kit.tsx`).

---

## 4. Phase 1 Design: Core Platform

### 4.1 Information Architecture & Routes

Top-level workspace tabs (rendered inside `AppShell` on `/incidents/*` index pages):
- `/incidents` — **Events**: filterable list of medication incidents and near misses, status badges, quick "New Incident / Near Miss" CTA, and owner-only "Export All Records" action.
- `/incidents/cqi` — **CQI Action Plans**: open, in-progress, completed, and verified plans with assignee, due date, overdue indicator, and linked events/SSAs.
- `/incidents/meetings` — **Quarterly Meetings**: list of quarterly CQI meetings (`YYYY-Q1`..`Q4`), attendees, reviewed event counts, and PDF download.
- `/incidents/ssa` — **Safety Self-Assessments**: biennial tracker for ISMP Canada MSSA and Pharmapod PSSA, showing last completed date, next due date (+2 years), and status.

Focused inner routes (rendered inside `PageShell` with `BackButton`):
- `/incidents/new` — Guided form to record a medication incident or near miss.
- `/incidents/[id]` — Event detail, edit form, revision history, local-only notes, and linked CQI action plans.
- `/incidents/meetings/new` and `/incidents/meetings/[id]` — Create/edit quarterly CQI meeting and generate printable PDF minutes.

### 4.2 Required 15-Field Data Schema (Incidents vs. Near Misses)

Every record in `public.incidents` has `event_kind IN ('incident', 'near_miss')`. All 15 fields are required for `incident`; fields 1–11 and 13–15 are required for `near_miss`, while field 12 (`degree_of_harm`) is omitted from the UI and constrained to `NULL` in the database.

| # | Field | Column / Type | Validation & Rules |
|---|---|---|---|
| 1 | Date of incident | `incident_date` (`DATE`) | Required; cannot be in the future |
| 2 | Time of incident | `incident_time` (`TIME`) | Required (`HH:MM`) |
| 3 | Patient DOB or age range | `patient_dob` (`DATE`), `patient_age_range` (`TEXT`) | At least one required (DB `CHECK`: `patient_dob IS NOT NULL OR patient_age_range IS NOT NULL`). Age ranges: `<1`, `1-12`, `13-17`, `18-64`, `65-79`, `80+`, `unknown` |
| 4 | Patient gender | `patient_gender` (`TEXT`) | Required: `female`, `male`, `non_binary`, `other`, `prefer_not_to_say`, `unknown` |
| 5 | Type of incident | `incident_type` (`TEXT`) | Required: `wrong_drug`, `wrong_strength`, `wrong_dose`, `wrong_patient`, `wrong_quantity`, `dtp` (Drug Therapy Problem) |
| 6 | Role of person who found it | `discovered_by_role` (`TEXT`) | Required: `pharmacist`, `technician`, `patient` (plus `other` if needed for completeness) |
| 7 | Prescriber role | `prescriber_role` (`TEXT`) | Required: `physician`, `pharmacist`, `nurse_practitioner` (plus `other` / `not_applicable` for OTC/DTP) |
| 8 | Medication system stages involved | `stages_involved` (`TEXT[]`) | Multi-select, min 1 required: `prescribing`, `order_entry`, `clinical_check`, `filling`, `final_check`, `counselling` |
| 9 | Medications involved | `medications` (`JSONB`) | Array of `{ drugName: string, strength: string, din: string }`; min 1 medication; `din` validated as 8-digit Health Canada DIN format when provided (required per medication) |
| 10 | Route of administration | `route_of_administration` (`TEXT`) | Required: `oral`, `topical`, `ophthalmic`, `otic`, `nasal`, `inhalation`, `subcutaneous`, `intramuscular`, `intravenous`, `rectal`, `vaginal`, `transdermal`, `sublingual`, `other` |
| 11 | Associated factors | `associated_factors` (`TEXT[]`) | Multi-select, min 1 required: `central_fill`, `compliance_packaging`, `compounded_medication`, `injection_by_pharmacy_professional`, `transition_of_care`, `none_of_the_above`. `none_of_the_above` is mutually exclusive with all other options |
| 12 | Degree of harm to patient | `degree_of_harm` (`TEXT`, nullable) | **Incidents only:** required (`no_harm`, `mild_harm`, `moderate_harm`, `severe_harm`, `death`). **Near misses:** omitted in UI and forced `NULL` (DB `CHECK`: `(event_kind = 'near_miss' AND degree_of_harm IS NULL) OR (event_kind = 'incident' AND degree_of_harm IS NOT NULL)`) |
| 13 | Incident description | `description` (`TEXT`) | Required free text. UI displays a prominent warning banner: *"Do not enter patient names, OHIP numbers, phone numbers, or other personal identifiers."* Client-side heuristic warns (non-blocking) if text resembles a 10-digit OHIP number, phone number, or email |
| 14 | Contributing factors | `contributing_factors` (`JSONB`) | Required: `{ categories: string[], details: string }` covering communication, workload/distractions, look-alike/sound-alike, technology/PMS, staffing, patient factors, environmental |
| 15 | Actions taken at pharmacy level | `actions_taken` (`TEXT`) | Required free text describing immediate patient follow-up and pharmacy-level corrective steps |

### 4.3 Database Schema & Structural Separation

All tables live in `public` (Supabase Postgres, encrypted at rest with AES-256, TLS in transit) and are strictly isolated by `pharmacy_id`:

1. **`public.incidents`** (NIDR-exportable core):
   - `id` (`UUID PRIMARY KEY`), `anonymous_export_id` (`UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE`), `pharmacy_id` (`UUID NOT NULL REFERENCES public.pharmacies`), `event_kind` (`'incident' | 'near_miss'`), the 15 AIMS fields above, `schema_version` (`INTEGER NOT NULL DEFAULT 1`), `created_by` (`UUID NOT NULL REFERENCES auth.users`), `updated_by` (`UUID NOT NULL REFERENCES auth.users`), `created_at` (`TIMESTAMPTZ`), `updated_at` (`TIMESTAMPTZ`).
   - **Export boundary:** `patient_dob` is stored here for local age calculation and clinical review; Phase 2 anonymous NIDR export converts `patient_dob` to `patient_age_range`, uses `anonymous_export_id` as the external record identifier (so post-upload edits can be transmitted idempotently), and strips `id`, `pharmacy_id`, `created_by`, and `updated_by`.
   - **Indexes:** Every AIMS table indexes `pharmacy_id` (and join tables index their FK columns) so RLS policies evaluate with indexed lookups.

2. **`public.incident_local_details`** (Local-only — NEVER exported to NIDR):
   - `incident_id` (`UUID PRIMARY KEY REFERENCES public.incidents(id) ON DELETE CASCADE`), `pharmacy_id` (`UUID NOT NULL REFERENCES public.pharmacies`), `status` (`'open' | 'under_review' | 'closed'`), `local_reference_code` (`TEXT`), `internal_notes` (`TEXT`), `staff_debrief_notes` (`TEXT`), `is_relief_entry` (`BOOLEAN NOT NULL DEFAULT FALSE`), `relief_staff_name` (`TEXT`), `relief_staff_role` (`TEXT`), `relief_staff_license` (`TEXT`), `updated_by` (`UUID NOT NULL REFERENCES auth.users`), `updated_at` (`TIMESTAMPTZ`).
   - Separated into its own table so Phase 2 NIDR export queries a dedicated `public.nidr_export_projection` view on `public.incidents` with zero join path to `incident_local_details`.

3. **`public.incident_revisions`** (Per-edit attribution):
   - `id` (`UUID PRIMARY KEY`), `incident_id` (`UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE`), `pharmacy_id` (`UUID NOT NULL`), `actor_id` (`UUID NOT NULL REFERENCES auth.users`), `action` (`'created' | 'updated'`), `changed_fields` (`TEXT[]`), `created_at` (`TIMESTAMPTZ NOT NULL DEFAULT NOW()`).

4. **`public.cqi_action_plans`** + **`public.cqi_action_plan_incidents`**:
   - `id`, `pharmacy_id`, `title`, `description`, `root_cause_summary`, `assigned_to` (`UUID REFERENCES auth.users`), `due_date` (`DATE`), `status` (`'open' | 'in_progress' | 'completed' | 'verified'`), `verification_notes`, `linked_ssa_id` (`UUID REFERENCES public.safety_self_assessments`), `created_by`, `updated_by`, `created_at`, `updated_at`.
   - Join table `cqi_action_plan_incidents (plan_id, incident_id)` allows many-to-many linking between incidents/near misses and CQI plans.

5. **`public.cqi_meetings`** + **`public.cqi_meeting_incidents`**:
   - `id`, `pharmacy_id`, `meeting_date` (`DATE`), `quarter` (`TEXT`, e.g. `2026-Q4`), `attendees` (`JSONB` array of `{ userId?: string, name: string, role: string }`), `notes` (`TEXT`), `action_items` (`JSONB` array of `{ description: string, linkedPlanId?: string, ownerName?: string, dueDate?: string }`), `created_by`, `updated_by`, `created_at`, `updated_at`.
   - Join table `cqi_meeting_incidents (meeting_id, incident_id)` records which events were reviewed at the meeting.

6. **`public.safety_self_assessments`**:
   - `id`, `pharmacy_id`, `tool` (`'ismp_mssa' | 'pharmapod_pssa'`), `status` (`'in_progress' | 'completed'`), `completed_date` (`DATE`), `next_due_date` (`DATE`), `external_reference` (`TEXT`), `findings_summary` (`TEXT`), `created_by`, `updated_by`, `created_at`, `updated_at`.

### 4.4 Core Workflows

1. **Medication Incident & Near-Miss Recording:**
   - User selects **Medication Incident** or **Near Miss** at the top of `/incidents/new`.
   - Switching to **Near Miss** hides field 12 (`Degree of harm`) and clears any prior value.
   - Multi-medication repeater supports adding/removing drugs (`drugName`, `strength`, `din`).
   - Relief staff toggle ("Recorded by / involving relief staff") reveals optional attribution fields (`relief_staff_name`, `relief_staff_role`, `relief_staff_license`) stored in `incident_local_details`.
   - Saving writes `incidents` + `incident_local_details` + `incident_revisions` + `audit.log` (`incident.created` / `incident.updated`).

2. **CQI Action Plans:**
   - Pharmacists and technicians can create a CQI action plan standalone on `/incidents/cqi` or directly from an incident detail page, quarterly meeting, or SSA.
   - Tracks assignee, due date, root cause summary, status (`open` → `in_progress` → `completed` → `verified`), and verification notes.

3. **Quarterly CQI Meetings:**
   - Guided meeting record for a selected quarter (`YYYY-Q1`–`Q4`): select attendees from pharmacy members (plus free-text for relief/guest staff), select reviewed incidents/near misses from that quarter, record discussion notes, attach or create CQI action items, and export a **Quarterly CQI Meeting Summary PDF** (`@react-pdf/renderer`) for OCP inspection binders.

4. **Biennial Safety Self-Assessments (SSA):**
   - Tracks ISMP Canada MSSA and Pharmapod PSSA completions, automatically computes `next_due_date` (+2 years from `completed_date`), highlights upcoming (within 60 days) or overdue assessments, and allows linking follow-up gaps to CQI action plans.

### 4.5 Security, Access Control, Relief Staff & PHIPA

- **Roles (`PharmacyMemberRole`):** `"owner" | "pharmacist" | "technician" | "relief"`.
  - **Owner:** Full access to all AIMS workflows, team invitations, audit log, and full pharmacy offboarding export.
  - **Pharmacist & Technician:** Individual primary-site accounts required; full create/read/update access to incidents, near misses, CQI plans, meetings, and SSAs for their active pharmacy.
  - **Relief Staff:** Two compliant options:
    1. **No primary-site account required:** A primary-site pharmacist/owner/technician logs or reviews the event and marks `is_relief_entry = true` with `relief_staff_name`, `relief_staff_role`, and `relief_staff_license` in `incident_local_details`. The authenticated user's `actor_id` and timestamp are still recorded in `audit.log` and `incident_revisions`.
    2. **Optional `relief` membership:** A pharmacy owner may invite a relief pharmacist/technician with the `relief` role, granting scoped create/read access to that pharmacy's AIMS records without team-management or offboarding-export privileges.
- **Row-Level Security (RLS) Policy Matrix:**
  - `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` is enabled on all 8 Phase 1 tables (`public.incidents`, `public.incident_local_details`, `public.incident_revisions`, `public.cqi_action_plans`, `public.cqi_action_plan_incidents`, `public.cqi_meetings`, `public.cqi_meeting_incidents`, `public.safety_self_assessments`). No `anon` policies exist (default deny).
  - All policies are scoped `TO authenticated` and use `(SELECT auth.uid())` (evaluated once per statement via initPlan) against `public.pharmacy_members` (`is_active = true`) to isolate every query to the user's active pharmacy memberships.
  - Core AIMS tables (`incidents`, `incident_local_details`, `cqi_action_plans`, `cqi_meetings`, `safety_self_assessments`) allow `SELECT`, `INSERT`, and `UPDATE` (with both `USING` and `WITH CHECK` enforcing `pharmacy_id` membership); **no `DELETE` policy** is defined so AIMS records cannot be hard-deleted.
  - `public.incident_revisions` is append-only (`SELECT` and `INSERT` only; no `UPDATE` or `DELETE` policy).
  - Join tables (`cqi_action_plan_incidents`, `cqi_meeting_incidents`) enforce `pharmacy_id` membership on the parent record in both `USING` and `WITH CHECK`.
- **Audit Logging:** New `audit.event_type` values: `incident.created`, `incident.updated`, `cqi_plan.created`, `cqi_plan.updated`, `cqi_meeting.recorded`, `ssa.recorded`, `incident.export_requested`. Allowed non-PHI metadata keys are registered in `ALLOWED_METADATA_KEYS` (`src/lib/audit-sanitize.ts`).
- **PHIPA & Encryption:** TLS in transit, AES-256 at rest, Canadian region (`ca-central-1`) deployment requirement for production Supabase, and no patient identifiers in audit logs, URLs, or export filenames.
- **Offboarding Export:** `GET /api/incidents/export?format=json|csv` (owner-only, `requireRole("owner")`) exports all pharmacy AIMS records (`incidents`, `incident_local_details`, `incident_revisions`, `cqi_action_plans`, `cqi_meetings`, `safety_self_assessments`) in a standard machine-readable format and logs `incident.export_requested`.

---

## 5. Phase 2: ISMP Canada NIDR Integration (Deferred)

Phase 2 is **not implemented in Phase 1**; Phase 1 lays the schema (`public.incidents` vs. `public.incident_local_details`, `anonymous_export_id`, `schema_version`, and stable internal slugs) so Phase 2 drops in as an adapter without refactoring Phase 1 records.

### 5.0 Phase 1 → Phase 2 Transition Sequence
1. **OCP Platform Demo:** Complete the Phase 1 demo with OCP (`AIMS@ocpinfo.com`) showing 15-field capture, CQI plans, quarterly meetings, biennial SSA tracking, PHIPA/RLS/audit attribution, offboarding export, and the partitioned export-ready schema.
2. **Sign ISMP Canada DSPA:** Executing the Data Submission Protocol Agreement provides ISMP Canada's official **NIDR Data Dictionary & Technical Upload Specification** (exact canonical picklist codes, transport protocol, auth, and sandbox endpoints).
3. **Implement NIDR Adapter & Certify:** Add `src/lib/incidents/nidr-mapper.ts` (translating Phase 1 internal slugs → official NIDR codes and `patient_dob` → NIDR age-range bucket) and pass ISMP Canada's NIDR technical upload tests in sandbox.
4. **Per-Pharmacy DSA Activation:** As each pharmacy's Designated Manager executes their DSA with ISMP Canada, enable `daily_export_enabled = true` on `public.nidr_enrolment` for that pharmacy.

### 5.1 Daily Anonymous Export Pipeline
- **Schedule:** Daily background job (Supabase Edge Function + `pg_cron` or authenticated cron route) selecting `incidents` records that are complete, validated, and not yet exported (or updated since last export).
- **Strict De-identification:**
  - Queries only the anonymous projection of `public.incidents`; **never** joins `public.incident_local_details`.
  - Strips `pharmacy_id`, `created_by`, `updated_by`, and converts `patient_dob` → `patient_age_range` before serialization.
  - Runs automated PHI/identifier scrubbing check on free-text fields before queuing.
- **Pre-export Validation:** Validates all 15 fields (14 for near misses) against ISMP Canada NIDR schema rules before transmission; invalid records are flagged in `nidr_export_items` with `status = 'validation_error'` for pharmacy remediation.
- **Logging & Automatic Retries:**
  - `nidr_export_batches` & `nidr_export_items` log upload confirmations (ISMP receipt ID), validation errors, and HTTP/transport failures.
  - Failed uploads (`status = 'failed'`) retry automatically with exponential backoff (`retry_count`, `next_retry_at`, max attempts before alerting).

### 5.2 Aggregate Reporting & Enrolment Tracking
- **NIDR Enrolment & DSA Tracking:** `public.nidr_enrolment` table per pharmacy tracking `nidr_portal_enrolled`, `dsa_status` (`not_started | pending | signed`), `dsa_signed_at`, `ocp_verified_at`, and `daily_export_enabled`. RLS is enabled on all Phase 2 tables (`nidr_enrolment` readable by active members and updatable only by `owner` or `service_role`; `nidr_export_batches` and `nidr_export_items` readable by active pharmacy members for their own status and written only by the `service_role` export worker).
- **Aggregate Reporting:** Materialized/SQL aggregate views producing non-pharmacy-specific counts (by incident type, degree of harm, stages involved, quarter) for OCP and NIDR reporting without exposing pharmacy-identifying rows.
- **OCP Enrolment Verification:** Verification endpoint/handshake confirming a pharmacy's active AIMS platform enrolment to OCP without sharing pharmacy-specific incident data.

### 5.3 External Gates (Non-Code, Required Before Phase 2 Go-Live)
1. Complete OCP platform demonstration (`AIMS@ocpinfo.com`).
2. Execute Data Submission Protocol Agreement (DSPA) with ISMP Canada.
3. Pass ISMP Canada NIDR technical upload certification tests in staging/sandbox.

---

## 6. Approaches Considered and Rejected

1. **Storing local-only notes and NIDR fields in a single unstructured JSONB column:** Rejected because it makes structural de-identification brittle and error-prone during Phase 2 NIDR export. Separate tables (`incidents` vs. `incident_local_details`) enforce the boundary at the schema level.
2. **Client-side-only in-memory storage (the minor-ailments / MedsCheck pattern):** Rejected because OCP AIMS requires longitudinal tracking (CQI action plans, quarterly meetings, biennial SSAs, edit audit trails, and offboarding export).
3. **Requiring full primary-site accounts for all relief staff:** Rejected because OCP/pharmacy operations rely on short-term relief staff; supporting both optional `relief` memberships and delegated relief attribution satisfies auditability without operational friction.
4. **Implementing Phase 2 NIDR transport in Phase 1:** Rejected because ISMP Canada NIDR technical upload specs and DSPA signing are external gates; building against unverified endpoints risks rework.

---

## 7. Accessibility, Testing, Risks & Out of Scope

- **Accessibility:** Follows `PRODUCT.md` — WCAG 2.1 AA, large touch targets for counter tablets, keyboard-navigable forms, explicit error summaries linked to fields, and no colour-only status indicators.
- **Testing:**
  - Unit tests (`vitest`): 15-field validation (`incident` vs. `near_miss` harm rule, DOB/age-range rule, mutually exclusive `none_of_the_above`, DIN format), PHI heuristic warning, biennial SSA date calculation, offboarding export serializer, and anonymous NIDR projection zero-leakage test.
  - Component tests: `IncidentForm` (toggling near miss hides field 12, relief attribution fields, PHI warning), CQI & meeting forms, and `@react-pdf/renderer` meeting PDF output.
  - Gates: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.
- **Risks & Mitigations:**
  - *Pharmacist enters patient name in free-text description:* Prominent warning banner + non-blocking client-side pattern detector (OHIP, phone, email).
  - *Pharmacy switches AIMS vendor:* Owner-only JSON + CSV export downloads all pharmacy records in standard format.
  - *Supabase region compliance:* Production project must be provisioned in `ca-central-1` (Canada) for PHIPA alignment.
