# App Optimization Implementation Plan

> **For agentic implementation:** Carry out each task in order and run the verification commands at the end.

**Goal:** Implement the 5 optimizations specified in `docs/superpowers/specs/2026-12-02-app-optimization-design.md`.

---

### Task 1: Lazy-load `@react-pdf/renderer` on `/adapt` and `/renew`
- **File:** `src/components/adaptation/step-notify.tsx`
- Remove top-level static imports of `AdaptationPrescriptionPdf` and `AdaptationNotificationPdf`.
- Inside `onDownload`, dynamically import both in parallel before `downloadPdf`:
  ```ts
  const [{ AdaptationPrescriptionPdf }, { AdaptationNotificationPdf }] = await Promise.all([
    import("./adaptation-prescription-pdf"),
    import("./adaptation-notification-pdf"),
  ])
  ```

### Task 2: Lazy-load `pdf-lib` on `/medscheck`
- **File:** `src/components/medscheck/medscheck-wizard.tsx`
- Replace static `import { StepGenerate } from "./step-generate"` with `next/dynamic`:
  ```ts
  import dynamic from "next/dynamic"

  const StepGenerate = dynamic(
    () => import("./step-generate").then((m) => m.StepGenerate),
    {
      loading: () => (
        <p className="text-sm text-muted-foreground">Loading document generator…</p>
      ),
    },
  )
  ```

### Task 3: Convert `AilmentGrid` to a Server Component
- **File:** `src/components/ailment-grid.tsx`
- Remove `"use client"` from line 1.

### Task 4: Parallelize `getProfile()` and deduplicate `loadPharmacyDefaults()`
- **File:** `src/lib/auth-guards.ts`
  - Import `cache` from `"react"` and wrap `getProfile`.
  - After `supabase.auth.getUser()`, run `profiles` select and active `pharmacy_members` select in parallel via `Promise.all`, then match `activeRole` for `data.pharmacy_id` in memory.
- **File:** `src/lib/pharmacy-context.ts`
  - Add and export `loadPharmacyDefaults(profile: Profile): Promise<PharmacyDefaults | null>`.
- **Files:** `src/app/adapt/page.tsx`, `src/app/renew/page.tsx`, `src/app/medscheck/page.tsx`, `src/app/vaccinate/[vaccine]/page.tsx`, `src/app/assess/[ailment]/page.tsx`
  - Replace duplicated inline `pharmacies` queries with `loadPharmacyDefaults(profile)`.
  - Rename `RenewPage` in `src/app/adapt/page.tsx` to `AdaptPage`.

### Task 5: Remove dead legacy adaptation step files
- Confirm no imports remain, then delete:
  - `src/components/adaptation/step-original.tsx`
  - `src/components/adaptation/step-patient.tsx`
  - `src/components/adaptation/step-controlled.tsx`

### Task 6: Verify
1. `npx tsc --noEmit`
2. `npx vitest run src/__tests__/adaptation-wizard.test.tsx src/__tests__/medscheck-wizard.test.tsx src/__tests__/medscheck-step-generate.test.tsx src/__tests__/ailment-grid.test.tsx src/__tests__/vaccination-wizard.test.tsx`
3. `npm run build`
