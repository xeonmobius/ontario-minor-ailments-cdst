import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen, within } from "@testing-library/react"

const { getAuditLog } = vi.hoisted(() => ({ getAuditLog: vi.fn() }))
vi.mock("@/lib/audit-actions", () => ({ getAuditLog }))
vi.mock("@/lib/auth-guards", () => ({ requireRole: vi.fn(async () => ({ id: "u-1", pharmacyId: "p-1" })) }))
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    from: () => ({
      select: () => ({
        in: async () => ({ data: [{ id: "u-1", full_name: "Jane Doe" }], error: null }),
      }),
    }),
  })),
}))
vi.mock("@/components/page-shell", () => ({ PageShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }))

import AuditPage from "@/app/settings/audit/page"

afterEach(cleanup)

describe("audit log page", () => {
  it("lists the pharmacy's audit events in plain words with who did them", async () => {
    const fingerprint = "b".repeat(64)
    getAuditLog.mockResolvedValue([
      { id: "e-2", event_type: "medscheck.forms_generated", actor_id: "u-1", created_at: "2026-11-29T15:04:05+00:00", metadata: { patient_signature: "on_screen", pharmacist_signature: "on_paper", acknowledgement_fingerprint: fingerprint } },
      { id: "e-1", event_type: "auth.login", actor_id: "u-1", created_at: "2026-11-29T14:00:00+00:00", metadata: {} },
    ])
    render(await AuditPage())
    const table = screen.getByRole("table")
    expect(within(table).getByText("MedsCheck forms generated")).toBeInTheDocument()
    expect(within(table).getByText("Patient signed on screen")).toBeInTheDocument()
    expect(within(table).getByText("Pharmacist signed on paper")).toBeInTheDocument()
    expect(within(table).getAllByText("Jane Doe")).toHaveLength(2)
    expect(within(table).getByText("Signed in")).toBeInTheDocument()
    expect(table).toHaveTextContent(fingerprint)
  })

  it("says plainly when nothing has been recorded yet", async () => {
    getAuditLog.mockResolvedValue([])
    render(await AuditPage())
    expect(screen.getByText(/No audit events recorded yet/)).toBeInTheDocument()
    expect(screen.getByText(/run the database script/)).toBeInTheDocument()
  })

  it("names a team member it cannot look up without failing", async () => {
    getAuditLog.mockResolvedValue([
      { id: "e-3", event_type: "auth.logout", actor_id: "u-404", created_at: "2026-11-29T14:00:00+00:00", metadata: {} },
    ])
    render(await AuditPage())
    expect(screen.getByRole("table")).toHaveTextContent("Team member")
  })
})
