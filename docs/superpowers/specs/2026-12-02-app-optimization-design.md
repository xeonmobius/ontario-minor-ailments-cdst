# Application Optimization Design

## Goal

Reduce client-side JavaScript bundle size, eliminate redundant server-to-Supabase round trips, and remove dead code across the CDST application without changing any clinical behavior, validation rules, or PHI boundaries.

## Scope

Five targeted optimizations verified against the current codebase:

1. **Lazy-load `@react-pdf/renderer` (~1.2 MB) on `/adapt` and `/renew`**
2. **Lazy-load `pdf-lib` (~500 KB) on `/medscheck`**
3. **Convert `AilmentGrid` to a Server Component on `/assess`**
4. **Parallelize `getProfile()` and deduplicate `loadPharmacyDefaults()`**
5. **Remove dead legacy adaptation step components**

## Verified Facts

- `src/components/adaptation/step-notify.tsx` statically imports `AdaptationPrescriptionPdf` and `AdaptationNotificationPdf`, pulling `@react-pdf/renderer` (~1.2 MB) into the initial `/adapt` and `/renew` client bundles even though `src/lib/pdf-helpers.ts` already lazy-loads `pdf()`. Both `wizard-container.tsx` and `vaccination-wizard.tsx` already use dynamic `import()` on download.
- `src/components/medscheck/medscheck-wizard.tsx` statically imports `StepGenerate`, pulling `pdf-lib` (~500 KB) into the initial `/medscheck` client bundle on Step 1.
- `src/components/ailment-grid.tsx` has `"use client"` at line 1 despite having no hooks, event handlers, or client state (`AilmentCard` and `GridTileLink` work as Server Components). Shipping it as a Client Component serializes all 19 ailment clinical definitions to the `/assess` dashboard client bundle.
- `src/lib/auth-guards.ts` (`getProfile`) runs 3 sequential Supabase round trips (`auth.getUser()` → `profiles` → `pharmacy_members`) and is not wrapped in React `cache()`. Additionally, 5 page routes (`adapt/page.tsx`, `renew/page.tsx`, `medscheck/page.tsx`, `vaccinate/[vaccine]/page.tsx`, `assess/[ailment]/page.tsx`) duplicate the same inline `pharmacies` query and `PharmacyDefaults` mapping.
- `src/components/adaptation/step-original.tsx`, `step-patient.tsx`, and `step-controlled.tsx` have zero remaining imports after the 2-step adaptation/renewal refactor.

## Optimizations

### 1. Lazy-load `@react-pdf/renderer` on `/adapt` and `/renew`
- **File:** `src/components/adaptation/step-notify.tsx`
- Remove top-level imports of `AdaptationPrescriptionPdf` and `AdaptationNotificationPdf`.
- Dynamically import both inside `onDownload` via `Promise.all([import("./adaptation-prescription-pdf"), import("./adaptation-notification-pdf")])`.
- **Impact:** Removes ~1.2 MB of `@react-pdf/renderer` JS from the initial `/adapt` and `/renew` route bundles.

### 2. Lazy-load `pdf-lib` on `/medscheck`
- **File:** `src/components/medscheck/medscheck-wizard.tsx`
- Replace static `import { StepGenerate } from "./step-generate"` with `next/dynamic(() => import("./step-generate").then((m) => m.StepGenerate), { loading: ... })`.
- **Impact:** Defers ~500 KB of `pdf-lib` until the pharmacist reaches Step 4 (`Generate`).

### 3. Convert `AilmentGrid` to a Server Component
- **File:** `src/components/ailment-grid.tsx`
- Remove `"use client"`.
- **Impact:** Eliminates client-side hydration and serialization of the 19-ailment clinical dataset on `/assess`.

### 4. Cut Supabase round trips & deduplicate pharmacy defaults loader
- **File:** `src/lib/auth-guards.ts`
  - Wrap `getProfile` in React `cache()` so multiple calls within a single request share one result.
  - Run the `profiles` query and active `pharmacy_members` query in parallel via `Promise.all` after `auth.getUser()`, matching `activeRole` against `profile.pharmacy_id` in memory. Cuts `getProfile()` from 3 sequential round trips to 2.
- **File:** `src/lib/pharmacy-context.ts`
  - Export `loadPharmacyDefaults(profile: Profile): Promise<PharmacyDefaults | null>` as the single shared loader for `PharmacyDefaults`.
- **Files:** `src/app/adapt/page.tsx`, `src/app/renew/page.tsx`, `src/app/medscheck/page.tsx`, `src/app/vaccinate/[vaccine]/page.tsx`, `src/app/assess/[ailment]/page.tsx`
  - Replace duplicated inline `pharmacies` queries with `loadPharmacyDefaults(profile)` (preserving `Promise.all([loadPharmacyDefaults(profile), getSignatureAction()])` in `assess/[ailment]/page.tsx`).
  - Fix copy-pasted `RenewPage` function name in `src/app/adapt/page.tsx` → `AdaptPage`.

### 5. Remove dead legacy adaptation step files
- Delete `src/components/adaptation/step-original.tsx`, `src/components/adaptation/step-patient.tsx`, and `src/components/adaptation/step-controlled.tsx`.

## Non-Goals

- Changing `src/app/api/db-test/route.ts` or `package.json` dependencies (`react-signature-canvas` / `signature_pad` are still referenced).
- Altering any clinical protocol, PDF layout, or RLS/auth security model.

## Verification

1. `npx tsc --noEmit` exits 0.
2. `npx vitest run src/__tests__/adaptation-wizard.test.tsx src/__tests__/medscheck-wizard.test.tsx src/__tests__/medscheck-step-generate.test.tsx src/__tests__/ailment-grid.test.tsx src/__tests__/vaccination-wizard.test.tsx` passes.
3. `npm run build` succeeds cleanly.
