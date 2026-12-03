# Audit Log Viewer & Defense-in-Depth PHI Protection — Design

**Date:** 2026-12-02
**Status:** Proposed
**Scope:** Harden the audit log write path, owner-facing viewer (`/settings/audit`), and CSV export so PHI is strictly excluded/hidden at every layer, while adding filtering, pagination, `adaptation.performed` support, and PHI-safe CSV export.

---

## 1. Goal

Guarantee that **no Patient Health Information (PHI)** can be written to, rendered in, or exported from the pharmacy audit log (`/settings/audit`), while giving pharmacy owners practical tools to inspect and export their account's audit trail (category/actor/date filtering, pagination, plain-English rendering for `adaptation.performed`, and CSV export).

---

## 2. Regulatory & Privacy Basis

- **PHIPA s.10.1 & s.12 (Ontario):** Custodians must maintain tamper-evident audit logs and protect PHI against unauthorized use or disclosure. The Supabase `audit.log` table is explicitly designed as a **non-PHI** audit log; PHI records belong only on the dedicated PHI host when enabled.
- **PIPEDA Principle 4.7 & Data Minimization:** Staff emails (`old_email`, `new_email`, `invite_email`) are PII, not PHI, and should be masked on display/export to minimize unnecessary exposure.
- **Defense-in-Depth Principle:** Never rely on caller discipline alone to keep PHI out of `audit.log`. Enforce allowlisting and PHI scrubbing at **all three layers**: write-side, read/render-side, and export-side.

---

## 3. Current State & Verified Gaps

Inspected against the current codebase (`src/lib/audit-actions.ts`, `src/lib/audit-view.ts`, `src/app/settings/audit/page.tsx`, and all `logAuditEvent` / `rpc("log_event")` callers):

1. **Unfiltered metadata rendering (`src/lib/audit-view.ts`):** `genericDetails(metadata)` renders every key-value pair verbatim for all event types except `medscheck.forms_generated`. If any caller or legacy row includes a PHI key or PHI-shaped value, it is displayed raw on `/settings/audit`.
2. **Missing `adaptation.performed` support (`src/lib/audit-view.ts`):** `adaptation.performed` is absent from `EVENT_TITLES` and has no dedicated formatter, so `notification_fingerprint` renders as a generic key-value line instead of the structured fingerprint block used for MedsCheck.
3. **No write-side allowlist or scrubber (`src/lib/audit-actions.ts`):** `logAuditEvent` forwards `metadata` straight to `supabase.rpc("log_event", ...)` with no per-event key allowlist or PHI pattern check.
4. **Array-typed `changed` metadata (`src/app/settings/pharmacy/pharmacy-form.tsx`, `src/app/settings/profile/profile-form.tsx`):** Both forms pass `changed` as a `string[]` array (`["name", ...]`), which conflicts with the database `log_event` flat-object validation unless normalized to a comma-separated string.
5. **Unmasked staff emails (`src/lib/auth-actions.ts`, `src/app/settings/profile/profile-form.tsx`):** `auth.email_change` (`old_email`, `new_email`) and `team.invite_created` (`invite_email`) store and display full email addresses in plaintext.
6. **Limited viewer & no export (`src/app/settings/audit/page.tsx`, `src/lib/audit-actions.ts`):** `getAuditLog(limit, offset)` has no filter parameters and returns no total count. The page is capped at 200 rows with no filtering, no pagination, no CSV export, and an empty-state message that only mentions MedsCheck.

---

## 4. Design

### 4.1 Defense-in-Depth PHI Protection (3 Layers)

#### Layer 1 — Shared Sanitizer (`src/lib/audit-sanitize.ts`)

A pure, dependency-free module shared by the write path, view formatter, and CSV export route.

1. **Strict Per-Event Allowlist (`ALLOWED_METADATA_KEYS`):**
   Covers all 21 `EventType` values defined in `src/lib/audit-actions.ts`:

   | Event Type | Allowed Metadata Keys |
   |---|---|
   | `auth.login` | `["method"]` |
   | `auth.logout` | `[]` |
   | `auth.login_failed` | `[]` |
   | `auth.signup` | `["pharmacy_name", "terms_version"]` |
   | `auth.password_change` | `["method"]` |
   | `auth.email_change` | `["old_email", "new_email"]` (masked on render/export) |
   | `pharmacy.created` | `["pharmacy_id", "pharmacy_name"]` |
   | `pharmacy.updated` | `["changed"]` (field names only; arrays flattened to comma-separated string) |
   | `pharmacy.switched` | `["pharmacy_id"]` |
   | `pharmacy.left` | `["pharmacy_id"]` |
   | `profile.updated` | `["changed"]` (field names only; arrays flattened to comma-separated string) |
   | `team.invite_created` | `["invite_email"]` (masked on render/export) |
   | `team.invite_accepted` | `[]` |
   | `assessment.opened` | `[]` |
   | `pdf.generated` | `["document_type"]` |
   | `export.requested` | `["format"]` |
   | `consent.captured` | `["consent_id", "statement_version", "capture_method"]` |
   | `signature.applied` | `["signature_id", "attestation_version"]` |
   | `vaccination.administered` | `["vaccination_id"]` |
   | `adaptation.performed` | `["service_type", "prescriber_notified", "notification_fingerprint"]` |
   | `medscheck.forms_generated` | `["patient_signature", "pharmacist_signature", "acknowledgement_fingerprint"]` |

2. **Explicit PHI Key Denylist (`PHI_KEY_PATTERN`):**
   Case-insensitive match against keys containing:
   `patient`, `ohip`, `health_card`, `dob`, `birth`, `drug`, `medication`, `ailment`, `diagnosis`, `symptom`, `allerg`, `rationale`, `clinical_note`, `notes`, `signature_data`, `signer_name`, `lot_number`, `address`, `postal`, `phone`, `fax`, `mrn`, `hin`.
   Always stripped—even for unknown future `event_type` values.

3. **Value-Level PHI Pattern Detector & Redactor (`containsPhiPattern` / `redactPhiValue`):**
   Applied to stringified values that are **not** valid UUIDs or 64-character lowercase hex fingerprints:
   - **Ontario OHIP / 10-digit health card numbers:** `/\b\d{4}[-\s]?\d{3}[-\s]?\d{3}(\s?[A-Za-z]{2})?\b/`
   - **Base64 / image data URLs:** `/^data:image\//i`
   - **Phone numbers:** `/\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/`
   - **Dates of birth (`YYYY-MM-DD` / `YYYY/MM/DD`):** `/\b(?:19|20)\d{2}[-/](?:0[1-9]|1[0-2])[-/](?:0[1-9]|[12]\d|3[01])\b/` (except on `*_version` keys such as `terms_version` or `statement_version`)
   - **Email addresses on non-email-allowlisted keys:** `/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i`

   On write, keys whose values trigger `containsPhiPattern` are dropped. On display/export, any surviving match is replaced with `"[REDACTED]"`.

4. **Staff Email Masking (`maskEmail`):**
   Masks `old_email`, `new_email`, and `invite_email` at render/export time: `"jane.doe@pharmacy.ca"` → `"j***@pharmacy.ca"`. Single-char local parts become `"*@domain"`.

5. **Public Functions:**
   - `sanitizeAuditMetadataForWrite(eventType, metadata): Record<string, string>`:
     Enforces `ALLOWED_METADATA_KEYS`, flattens `changed` arrays (`["name", "phone"]` → `"name, phone"`), drops PHI-denied keys and PHI-patterned values, coerces remaining scalars to strings, and trims/drops excess keys if serialized JSON exceeds 1024 bytes.
   - `sanitizeAuditMetadataForDisplay(eventType, metadata): Record<string, string>`:
     For known event types, enforces `ALLOWED_METADATA_KEYS`; for all event types (including unknown future ones), strips `PHI_KEY_PATTERN` keys, masks staff emails on `old_email` / `new_email` / `invite_email`, and redacts any value matching `containsPhiPattern`.

#### Layer 2 — Write-Side Enforcement (`src/lib/audit-actions.ts`)

- `logAuditEvent` accepts `metadata: Record<string, unknown> = {}`, passes it through `sanitizeAuditMetadataForWrite(eventType, metadata)` before calling `supabase.rpc("log_event", ...)`.
- `getAuditLog(options)` accepts an options object:
  ```ts
  export interface AuditLogQuery {
    limit?: number
    offset?: number
    eventType?: string
    category?: AuditCategory
    actorId?: string
    fromDate?: string // YYYY-MM-DD (America/Toronto start of day)
    toDate?: string   // YYYY-MM-DD (America/Toronto end of day)
  }
  ```
  Returns `{ rows: AuditRow[]; total: number }` using Supabase `{ count: "exact" }`. Remains strictly scoped to `profile.pharmacy_id` unless `profile.is_platform_admin` is true.

#### Layer 3 — Read/Render & Export Enforcement

1. **Plain-English Formatter (`src/lib/audit-view.ts`):**
   - `describeAuditEvent` runs `sanitizeAuditMetadataForDisplay(row.event_type, row.metadata)` before building `details` or `fingerprint`.
   - Adds `"adaptation.performed": "Prescription adapted or renewed"` to `EVENT_TITLES`.
   - Formats `adaptation.performed` with:
     - Service type (`"Renewal"` / `"Adaptation"`)
     - Prescriber notification (`"Prescriber notified"` / `"Prescriber notification not required"`)
     - `notification_fingerprint` rendered in `DescribedAuditEvent.fingerprint` (matching MedsCheck's fingerprint block).

2. **Owner-Facing Audit Log Page (`src/app/settings/audit/page.tsx` & `src/components/audit/audit-filters.tsx`):**
   - Protected by `await requireRole("owner")`.
   - Reads URL `searchParams` (`category`, `actor`, `from`, `to`, `page`), with page size `50` (`PAGE_SIZE = 50`).
   - Category options: `all`, `auth`, `clinical` (`assessment.opened`, `consent.captured`, `signature.applied`, `vaccination.administered`, `adaptation.performed`, `medscheck.forms_generated`, `pdf.generated`, `export.requested`), `team` (`team.invite_created`, `team.invite_accepted`, `profile.updated`), `pharmacy` (`pharmacy.created`, `pharmacy.updated`, `pharmacy.switched`, `pharmacy.left`).
   - Renders `AuditFilters` (category select, actor select populated from pharmacy team members, from/to date inputs, Apply / Clear buttons, and an "Export CSV" link preserving active filters).
   - Renders Previous / Next pagination controls and `"Showing X–Y of Z entries"`.
   - Distinct empty states:
     - Filtered empty state: `"No audit events match your filters."` with a Clear filters link.
     - Unfiltered empty state: `"No audit events recorded yet."` with updated setup guidance (mentioning MedsCheck and Adaptation/Renewal migrations).

3. **PHI-Safe CSV Export (`src/app/api/audit/export/route.ts`):**
   - `GET /api/audit/export` protected by `requireRole("owner")`.
   - Parses the same filter query params (`category`, `actor`, `from`, `to`), fetches matching rows (capped at e.g. `2000` rows per export), and resolves actor names from `profiles`.
   - Runs every row through `describeAuditEvent` (which enforces `sanitizeAuditMetadataForDisplay`) so raw metadata never reaches the CSV.
   - Neutralizes CSV formula injection by prefixing cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'`.
   - Logs `export.requested` (`{ format: "csv" }`).
   - Responds with `Content-Type: text/csv; charset=utf-8` and `Content-Disposition: attachment; filename="audit-log-YYYY-MM-DD.csv"`.

---

## 5. Data, Modules & Files

- **New:**
  - `src/lib/audit-sanitize.ts` — allowlist, PHI key denylist, PHI value pattern scrubber, email masker, write/display sanitizers.
  - `src/components/audit/audit-filters.tsx` — client filter bar & CSV export link.
  - `src/app/api/audit/export/route.ts` — owner-only CSV export route handler.
  - `src/__tests__/audit-sanitize.test.ts` — unit tests for all sanitizer rules.
  - `src/__tests__/audit-export-route.test.ts` — route tests for auth, PHI redaction, formula-injection neutralization, and audit logging.
- **Modified:**
  - `src/lib/audit-actions.ts` — write-side sanitization in `logAuditEvent`; filtered + counted `getAuditLog(options)`.
  - `src/lib/audit-view.ts` — display-side sanitization, `adaptation.performed` title & formatter.
  - `src/app/settings/audit/page.tsx` — filterable, paginated owner view with distinct empty states.
  - `src/__tests__/audit-actions.test.ts`, `src/__tests__/audit-view.test.ts`, `src/__tests__/settings-audit-page.test.tsx`.
- **Database:** No migrations required. Uses existing `audit.log` table and `log_event` RPC.

---

## 6. Testing & Verification

- Unit tests for `audit-sanitize.ts` proving:
  - Unknown/PHI keys (`patient_name`, `ohip`, `dob`, `drug_name`, `allergies`, `signature_data`) are stripped on both write and display.
  - OHIP numbers, phone numbers, DOBs, and `data:image/...` URLs are dropped on write and `[REDACTED]` on display even under allowed keys.
  - Valid UUIDs and 64-hex SHA-256 fingerprints pass untouched.
  - `changed` arrays flatten to comma-separated strings; 1 KB metadata cap is enforced.
  - Staff emails are masked (`j***@pharmacy.ca`).
- Route tests for `/api/audit/export` proving owner-only access, PHI redaction, CSV formula-injection neutralization, and `export.requested` logging.
- Page & action tests for filtering, pagination, and `adaptation.performed` rendering.
- Gates: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.

---

## 7. Non-Goals

- Does not store PHI in `audit.log` or add a separate fly.io PHI audit log (that remains deferred to Phase 2 persistence).
- Does not add a UI for hash-chain verification (`chain_hash` verification remains a database/CLI administrative check).
- Does not alter existing `recordMedsCheckSigning` or `recordAdaptationPerformed` strict validators (they already enforce strict 2-key / 3-key shapes).
