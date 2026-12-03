import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen, within } from "@testing-library/react"

const { getAuditLog } = vi.hoisted(() => ({ getAuditLog: vi.fn() }))
vi.mock("@/lib/audit-actions", () => ({ getAuditLog }))
vi.mock("@/lib/auth-guards", () => ({ requireRole: vi.fn(async () => ({ id: "u-1", pharmacyId: "p-1" })) }))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}))
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    from: (table: string) => {
      if (table === "pharmacy_members") {
        return {
          select: () => ({
            eq: () => ({
              eq: async () => ({
                data: [{ user_id: "u-1", profiles: { id: "u-1", full_name: "Jane Doe" } }],
                error: null,
              }),
            }),
          }),
        }
      }
      return {
        select: () => ({
          in: async () => ({ data: [{ id: "u-1", full_name: "Jane Doe" }], error: null }),
        }),
      }
    },
  })),
}))
vi.mock("@/components/page-shell", () => ({ PageShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }))

import AuditPage from "@/app/settings/audit/page"

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(cleanup)

describe("audit log page", () => {
  it("lists the pharmacy's audit events in plain words with who did them", async () => {
    const fingerprint = "b".repeat(64)
    getAuditLog.mockResolvedValue({
      rows: [
        {
          id: "e-2",
          event_type: "medscheck.forms_generated",
          actor_id: "u-1",
          created_at: "2026-11-29T15:04:05+00:00",
          metadata: {
            patient_signature: "on_screen",
            pharmacist_signature: "on_paper",
            acknowledgement_fingerprint: fingerprint,
          },
        },
        {
          id: "e-1",
          event_type: "auth.login",
          actor_id: "u-1",
          created_at: "2026-11-29T14:00:00+00:00",
          metadata: {},
        },
      ],
      total: 2,
    })

    render(await AuditPage({}))
    const table = screen.getByRole("table")
    expect(within(table).getByText("MedsCheck forms generated")).toBeInTheDocument()
    expect(within(table).getByText("Patient signed on screen")).toBeInTheDocument()
    expect(within(table).getByText("Pharmacist signed on paper")).toBeInTheDocument()
    expect(within(table).getAllByText("Jane Doe")).toHaveLength(2)
    expect(within(table).getByText("Signed in")).toBeInTheDocument()
    expect(table).toHaveTextContent(fingerprint)
  })

  it("renders adaptation.performed events with notification fingerprint", async () => {
    const fingerprint = "e".repeat(64)
    getAuditLog.mockResolvedValue({
      rows: [
        {
          id: "e-3",
          event_type: "adaptation.performed",
          actor_id: "u-1",
          created_at: "2026-11-29T15:04:05+00:00",
          metadata: {
            service_type: "renewal",
            prescriber_notified: "yes",
            notification_fingerprint: fingerprint,
          },
        },
      ],
      total: 1,
    })

    render(await AuditPage({}))
    const table = screen.getByRole("table")
    expect(within(table).getByText("Prescription adapted or renewed")).toBeInTheDocument()
    expect(within(table).getByText("Service type: Renewal")).toBeInTheDocument()
    expect(within(table).getByText("Prescriber notified")).toBeInTheDocument()
    expect(table).toHaveTextContent(fingerprint)
  })

  it("says plainly when nothing has been recorded yet", async () => {
    getAuditLog.mockResolvedValue({ rows: [], total: 0 })
    render(await AuditPage({}))
    expect(screen.getByText(/No audit events recorded yet/)).toBeInTheDocument()
    expect(screen.getByText(/database scripts/)).toBeInTheDocument()
  })

  it("shows distinct empty state when filters match no events", async () => {
    getAuditLog.mockResolvedValue({ rows: [], total: 0 })
    render(await AuditPage({ searchParams: Promise.resolve({ category: "clinical", from: "2026-11-01" }) }))
    expect(screen.getByText(/No audit events match your filters/)).toBeInTheDocument()
    expect(screen.queryByText(/No audit events recorded yet/)).not.toBeInTheDocument()
    const clearLinks = screen.getAllByRole("link", { name: /Clear/i })
    expect(clearLinks.some((link) => link.getAttribute("href") === "/settings/audit")).toBe(true)
  })

  it("renders filter controls and Export CSV link preserving active filters", async () => {
    getAuditLog.mockResolvedValue({ rows: [], total: 0 })
    render(
      await AuditPage({
        searchParams: Promise.resolve({
          category: "clinical",
          actor: "u-1",
          from: "2026-11-01",
          to: "2026-11-30",
        }),
      }),
    )

    expect(screen.getByLabelText("Category")).toHaveValue("clinical")
    expect(screen.getByLabelText("Team member")).toHaveValue("u-1")
    expect(screen.getByLabelText("From")).toHaveValue("2026-11-01")
    expect(screen.getByLabelText("To")).toHaveValue("2026-11-30")

    const exportLink = screen.getByRole("link", { name: /Export CSV/i })
    expect(exportLink).toHaveAttribute(
      "href",
      "/api/audit/export?category=clinical&actor=u-1&from=2026-11-01&to=2026-11-30",
    )

    expect(getAuditLog).toHaveBeenCalledWith({
      category: "clinical",
      actorId: "u-1",
      fromDate: "2026-11-01",
      toDate: "2026-11-30",
      limit: 50,
      offset: 0,
    })
  })

  it("renders pagination summary and Previous/Next links when total exceeds 50", async () => {
    const fiftyRows = Array.from({ length: 50 }, (_, idx) => ({
      id: `e-${idx + 51}`,
      event_type: "auth.login",
      actor_id: "u-1",
      created_at: "2026-11-29T14:00:00+00:00",
      metadata: {},
    }))
    getAuditLog.mockResolvedValue({ rows: fiftyRows, total: 120 })

    render(
      await AuditPage({
        searchParams: Promise.resolve({ category: "auth", page: "2" }),
      }),
    )

    expect(getAuditLog).toHaveBeenCalledWith({
      category: "auth",
      actorId: undefined,
      fromDate: undefined,
      toDate: undefined,
      limit: 50,
      offset: 50,
    })
    expect(screen.getByText("Showing 51–100 of 120 entries")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Previous/i })).toHaveAttribute("href", "/settings/audit?category=auth")
    expect(screen.getByRole("link", { name: /Next/i })).toHaveAttribute("href", "/settings/audit?category=auth&page=3")
  })

  it("names a team member it cannot look up without failing", async () => {
    getAuditLog.mockResolvedValue({
      rows: [
        {
          id: "e-3",
          event_type: "auth.logout",
          actor_id: "u-404",
          created_at: "2026-11-29T14:00:00+00:00",
          metadata: {},
        },
      ],
      total: 1,
    })
    render(await AuditPage({}))
    expect(screen.getByRole("table")).toHaveTextContent("Team member")
  })
})
