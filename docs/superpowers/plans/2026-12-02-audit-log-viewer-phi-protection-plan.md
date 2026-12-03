# Audit Log Viewer & Defense-in-Depth PHI Protection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Harden `/settings/audit`, `logAuditEvent`, and a new CSV export endpoint with three-layer PHI protection (write-side allowlist + scrubber, display-side sanitizer + email masking, and PHI-safe CSV export), while adding filtering, pagination, and `adaptation.performed` rendering.

**Architecture:** One pure sanitizer module (`src/lib/audit-sanitize.ts`) enforces per-event metadata allowlists, PHI key denylisting, and PHI pattern scrubbing. `src/lib/audit-actions.ts` enforces write-side sanitization and provides filtered, counted queries. `src/lib/audit-view.ts`, `src/app/settings/audit/page.tsx`, and `src/app/api/audit/export/route.ts` enforce display/export sanitization and render plain-English entries.

**Tech Stack:** Next.js 16.2.6 (App Router, Server Components, Route Handlers), React 19, Supabase (`audit.log` schema + `log_event` RPC), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-02-audit-log-viewer-phi-protection-design.md`

## Global Constraints

- Work from `cdst-app/`.
- Never relax `requireRole("owner")` on `/settings/audit` or `/api/audit/export`.
- Never log or render raw PHI: no patient names, OHIP/health card numbers, DOBs, drug names, diagnoses, allergies, or signature images.
- Keep `audit.log` metadata flat string-only JSON within 1024 bytes.
- Preserve existing `recordMedsCheckSigning` and `recordAdaptationPerformed` strict validators.
- Gates before the last commit: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` — zero failures.

## Review Focus

1. An unknown or accidental PHI key (`patient_name`, `ohip`, `dob`, `drug_name`, `allergies`, `signature_data`) passed to `logAuditEvent` or present in a DB row must never be persisted or rendered. Pinned in Tasks 1–3.
2. A PHI-shaped value (10-digit OHIP number, phone number, DOB, or `data:image/png` URL) tucked inside an allowed key must be dropped on write and `[REDACTED]` on display/export, while valid UUIDs and 64-hex fingerprints pass untouched. Pinned in Task 1.
3. Staff emails (`old_email`, `new_email`, `invite_email`) must be masked (`j***@pharmacy.ca`) in both the UI and CSV export. Pinned in Tasks 1, 3, and 4.
4. `adaptation.performed` must render with `"Prescription adapted or renewed"`, plain-English service type and notification status, and its `notification_fingerprint` in the fingerprint block. Pinned in Task 3.
5. CSV export must neutralize formula injection (`=`, `+`, `-`, `@`), require `owner` role, and log `export.requested`. Pinned in Task 4.

---

### Task 1: Shared PHI Sanitizer (`src/lib/audit-sanitize.ts`)

**Files:**
- Create: `src/lib/audit-sanitize.ts`
- Test: `src/__tests__/audit-sanitize.test.ts`

**Interfaces:**
- Produces in `src/lib/audit-sanitize.ts`:
  - `ALLOWED_METADATA_KEYS: Record<string, readonly string[]>` (all 21 `EventType` keys)
  - `maskEmail(email: string): string`
  - `containsPhiPattern(value: string, key?: string): boolean`
  - `sanitizeAuditMetadataForWrite(eventType: string, metadata: Record<string, unknown>): Record<string, string>`
  - `sanitizeAuditMetadataForDisplay(eventType: string, metadata: Record<string, unknown> | null | undefined): Record<string, string>`
- Consumes: nothing.

- [ ] **Step 1: Write the failing test**

Create `src/__tests__/audit-sanitize.test.ts`:
```ts
import { describe, expect, it } from "vitest"
import {
  containsPhiPattern,
  maskEmail,
  sanitizeAuditMetadataForDisplay,
  sanitizeAuditMetadataForWrite,
} from "@/lib/audit-sanitize"

describe("maskEmail", () => {
  it("masks the local part while preserving first char and domain", () => {
    expect(maskEmail("jane.doe@pharmacy.ca")).toBe("j***@pharmacy.ca")
    expect(maskEmail("a@b.ca")).toBe("*@b.ca")
  })
})

describe("containsPhiPattern", () => {
  it("flags OHIP numbers, phone numbers, DOBs, and image data URLs", () => {
    expect(containsPhiPattern("1234-567-890 AB")).toBe(true)
    expect(containsPhiPattern("416-555-0199")).toBe(true)
    expect(containsPhiPattern("1985-04-12", "note")).toBe(true)
    expect(containsPhiPattern("data:image/png;base64,AAA")).toBe(true)
  })

  it("allows UUIDs, 64-hex fingerprints, and version dates", () => {
    expect(containsPhiPattern("550e8400-e29b-41d4-a716-446655440000")).toBe(false)
    expect(containsPhiPattern("a".repeat(64))).toBe(false)
    expect(containsPhiPattern("2026-11-29", "terms_version")).toBe(false)
  })
})

describe("sanitizeAuditMetadataForWrite", () => {
  it("enforces per-event allowlist and strips PHI keys", () => {
    const out = sanitizeAuditMetadataForWrite("consent.captured", {
      consent_id: "550e8400-e29b-41d4-a716-446655440000",
      statement_version: "v1",
      capture_method: "signature",
      patient_name: "John Smith",
      ohip: "1234-567-890",
      extra_key: "ignored",
    })
    expect(out).toEqual({
      consent_id: "550e8400-e29b-41d4-a716-446655440000",
      statement_version: "v1",
      capture_method: "signature",
    })
  })

  it("flattens changed arrays and drops PHI-patterned values", () => {
    expect(sanitizeAuditMetadataForWrite("pharmacy.updated", { changed: ["name", "phone"] })).toEqual({
      changed: "name, phone",
    })
    expect(sanitizeAuditMetadataForWrite("pharmacy.created", { pharmacy_name: "416-555-0199", pharmacy_id: "p-1" })).toEqual({
      pharmacy_id: "p-1",
    })
  })

  it("enforces the 1KB serialized limit", () => {
    const out = sanitizeAuditMetadataForWrite("pharmacy.created", {
      pharmacy_id: "p-1",
      pharmacy_name: "x".repeat(1500),
    })
    expect(Buffer.byteLength(JSON.stringify(out), "utf8")).toBeLessThanOrEqual(1024)
  })
})

describe("sanitizeAuditMetadataForDisplay", () => {
  it("masks staff emails and redacts surviving PHI patterns", () => {
    expect(
      sanitizeAuditMetadataForDisplay("auth.email_change", {
        old_email: "old.user@example.com",
        new_email: "new.user@example.com",
      }),
    ).toEqual({
      old_email: "o***@example.com",
      new_email: "n***@example.com",
    })

    expect(
      sanitizeAuditMetadataForDisplay("something.future", {
        patient_dob: "1990-01-01",
        safe_ref: "1234-567-890",
      }),
    ).toEqual({
      safe_ref: "[REDACTED]",
    })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/audit-sanitize.test.ts`
Expected: FAIL with module not found (`@/lib/audit-sanitize`).

- [ ] **Step 3: Implement `src/lib/audit-sanitize.ts`**

Implement `ALLOWED_METADATA_KEYS`, `PHI_KEY_PATTERN`, `maskEmail`, `containsPhiPattern`, `sanitizeAuditMetadataForWrite`, and `sanitizeAuditMetadataForDisplay` per Spec §4.1.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/audit-sanitize.test.ts`
Expected: PASS.

---

### Task 2: Write-Side Sanitization & Filtered Queries (`src/lib/audit-actions.ts`)

**Files:**
- Modify: `src/lib/audit-actions.ts`
- Modify: `src/__tests__/audit-actions.test.ts`

**Interfaces:**
- Produces in `src/lib/audit-actions.ts`:
  - `type AuditCategory = "all" | "auth" | "clinical" | "team" | "pharmacy"`
  - `interface AuditLogQuery { limit?: number; offset?: number; eventType?: string; category?: AuditCategory; actorId?: string; fromDate?: string; toDate?: string }`
  - `logAuditEvent(eventType: EventType, metadata?: Record<string, unknown>, resourceType?: string, resourceId?: string): Promise<void>`
  - `getAuditLog(options?: AuditLogQuery): Promise<{ rows: AuditRow[]; total: number }>`
- Consumes: `sanitizeAuditMetadataForWrite` from `src/lib/audit-sanitize.ts`.

- [ ] **Step 1: Write failing tests in `src/__tests__/audit-actions.test.ts`**

Add test cases verifying:
- `logAuditEvent` strips disallowed/PHI keys and flattens `changed` arrays before calling `supabase.rpc("log_event", ...)`.
- `getAuditLog({ category: "clinical", actorId: "u-1", fromDate: "2026-11-01", toDate: "2026-11-30", limit: 50, offset: 0 })` applies `.in("event_type", ...)`, `.eq("actor_id", ...)`, `.gte("created_at", ...)`, `.lte("created_at", ...)`, and returns `{ rows, total }`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/audit-actions.test.ts`
Expected: FAIL.

- [ ] **Step 3: Update `src/lib/audit-actions.ts`**

- Pass `metadata` through `sanitizeAuditMetadataForWrite(eventType, metadata)` inside `logAuditEvent`.
- Update `getAuditLog` to accept `AuditLogQuery` (with `limit = 50`, `offset = 0`), apply category/eventType/actorId/date filters, select with `{ count: "exact" }`, and return `{ rows: data ?? [], total: count ?? 0 }`.
- Check all existing callers of `getAuditLog` in `src/` and update them to destructure `{ rows, total }`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/audit-actions.test.ts`
Expected: PASS.

---

### Task 3: Display-Side Sanitization & `adaptation.performed` Formatter (`src/lib/audit-view.ts`)

**Files:**
- Modify: `src/lib/audit-view.ts`
- Modify: `src/__tests__/audit-view.test.ts`

**Interfaces:**
- Produces in `src/lib/audit-view.ts`:
  - `EVENT_TITLES["adaptation.performed"] = "Prescription adapted or renewed"`
  - `describeAuditEvent(row: AuditRow, actorName: string | null): DescribedAuditEvent` (sanitizing `row.metadata` via `sanitizeAuditMetadataForDisplay` first)
- Consumes: `sanitizeAuditMetadataForDisplay` from `src/lib/audit-sanitize.ts`.

- [ ] **Step 1: Write failing tests in `src/__tests__/audit-view.test.ts`**

Add tests verifying:
- `adaptation.performed` renders title `"Prescription adapted or renewed"`, readable service type + notification status, and `notification_fingerprint` in `described.fingerprint`.
- Any PHI key (`patient_name`, `ohip`, `dob`) or OHIP pattern in `row.metadata` is stripped/redacted by `describeAuditEvent`.
- `auth.email_change` and `team.invite_created` display masked emails (`o***@example.com`).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/audit-view.test.ts`
Expected: FAIL.

- [ ] **Step 3: Update `src/lib/audit-view.ts`**

- Run `sanitizeAuditMetadataForDisplay(row.event_type, row.metadata)` at the top of `describeAuditEvent`.
- Add `"adaptation.performed": "Prescription adapted or renewed"` to `EVENT_TITLES`.
- Add `adaptation.performed` formatting branch returning service type detail, prescriber notification detail, and `fingerprint`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/audit-view.test.ts`
Expected: PASS.

---

### Task 4: PHI-Safe CSV Export Route (`src/app/api/audit/export/route.ts`)

**Files:**
- Create: `src/app/api/audit/export/route.ts`
- Create: `src/__tests__/audit-export-route.test.ts`

**Interfaces:**
- Produces in `src/app/api/audit/export/route.ts`:
  - `export async function GET(request: Request): Promise<Response>`
- Consumes: `requireRole` (`@/lib/auth-guards`), `getAuditLog` + `logAuditEvent` (`@/lib/audit-actions`), `describeAuditEvent` + `formatWhen` (`@/lib/audit-view`).

- [ ] **Step 1: Write the failing test**

Create `src/__tests__/audit-export-route.test.ts` testing:
- Calls `requireRole("owner")`.
- Calls `getAuditLog` with parsed filter params (`category`, `actor`, `from`, `to`).
- Logs `export.requested` with `{ format: "csv" }`.
- Redacts/strips any PHI in metadata, masks staff emails, neutralizes cells starting with `=`, `+`, `-`, `@` with a leading `'`, and sets `Content-Type: text/csv; charset=utf-8` and `Content-Disposition: attachment; filename="audit-log-..."`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/audit-export-route.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/app/api/audit/export/route.ts`**

Implement `GET` handler with `requireRole("owner")`, filter parsing, `describeAuditEvent` formatting, CSV escaping + formula-injection neutralization, and `logAuditEvent("export.requested", { format: "csv" })`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/audit-export-route.test.ts`
Expected: PASS.

---

### Task 5: Filterable, Paginated Audit Log Page (`src/app/settings/audit/page.tsx` & `src/components/audit/audit-filters.tsx`)

**Files:**
- Create: `src/components/audit/audit-filters.tsx`
- Modify: `src/app/settings/audit/page.tsx`
- Modify: `src/__tests__/settings-audit-page.test.tsx`

**Interfaces:**
- Produces in `src/components/audit/audit-filters.tsx`:
  - `AuditFilters({ actors, initialCategory, initialActor, initialFrom, initialTo, exportHref }: AuditFiltersProps)`
- Produces in `src/app/settings/audit/page.tsx`:
  - `AuditPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> })`

- [ ] **Step 1: Write failing tests in `src/__tests__/settings-audit-page.test.tsx`**

Update existing mocks for `{ rows, total }` return shape of `getAuditLog`, and add tests for:
- Rendering filter controls and Export CSV link.
- Rendering pagination summary and Previous/Next links when `total > 50`.
- Distinct filtered empty state (`"No audit events match your filters."`) vs unfiltered empty state (`"No audit events recorded yet."`).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/settings-audit-page.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `src/components/audit/audit-filters.tsx` and update `src/app/settings/audit/page.tsx`**

- Build `AuditFilters` using existing `src/components/ui/*` primitives (`Button`, `Input`, `Label`).
- Update `AuditPage` to parse `searchParams`, call `getAuditLog` with `PAGE_SIZE = 50`, load pharmacy team member names for the actor filter + table, render `AuditFilters`, table, pagination controls, and distinct empty states.

- [ ] **Step 4: Run test and full verification gates**

Run:
- `npx vitest run src/__tests__/settings-audit-page.test.tsx`
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`
Expected: All checks pass with zero failures.
