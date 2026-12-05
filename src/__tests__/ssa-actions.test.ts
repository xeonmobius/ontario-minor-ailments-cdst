import { beforeEach, describe, expect, it, vi } from "vitest"
import { computeNextSsaDueDate, getSsaDueStatus } from "@/lib/incidents/ssa-helpers"
import { recordSsaAction } from "@/lib/incidents/ssa-actions"

const mockInsert = vi.fn()
const mockLogAuditEvent = vi.fn()

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}))

vi.mock("@/lib/auth-guards", () => ({
  requireAuth: async () => ({
    id: "user-1",
    pharmacyId: "pharm-1",
    activeRole: "owner",
    isPlatformAdmin: false,
    fullName: "Jane Doe",
    email: "jane@pharmacy.ca",
    province: "ON",
    provincialLicense: "123456",
    createdAt: "2026-01-01T00:00:00Z",
  }),
}))

vi.mock("@/lib/audit-actions", () => ({
  logAuditEvent: (...args: unknown[]) => mockLogAuditEvent(...args),
}))

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: (table: string) => ({
      insert: (payload: unknown) => {
        mockInsert(table, payload)
        return {
          select: () => ({
            single: async () => ({ data: { id: "ssa-1" }, error: null }),
          }),
        }
      },
    }),
  }),
}))

describe("SSA helpers", () => {
  it("computes biennial due date (+2 years)", () => {
    expect(computeNextSsaDueDate("2026-12-04")).toBe("2028-12-04")
  })

  it("classifies up_to_date, due_soon, and overdue", () => {
    expect(getSsaDueStatus(null, "2026-12-04")).toBe("not_recorded")
    expect(getSsaDueStatus("2028-12-04", "2026-12-04")).toBe("up_to_date")
    expect(getSsaDueStatus("2027-01-15", "2026-12-04")).toBe("due_soon")
    expect(getSsaDueStatus("2026-11-01", "2026-12-04")).toBe("overdue")
  })
})

describe("recordSsaAction", () => {
  beforeEach(() => {
    mockInsert.mockReset()
    mockLogAuditEvent.mockReset()
  })

  it("records ISMP MSSA with computed next_due_date and logs ssa.recorded", async () => {
    const res = await recordSsaAction({
      tool: "ismp_mssa",
      status: "completed",
      completedDate: "2026-12-04",
      nextDueDate: null,
      externalReference: "MSSA-2026",
      findingsSummary: "Need stronger LASA shelf separation.",
    })
    expect(res).toEqual({ ok: true, id: "ssa-1" })
    expect(mockInsert).toHaveBeenCalledWith(
      "safety_self_assessments",
      expect.objectContaining({
        tool: "ismp_mssa",
        next_due_date: "2028-12-04",
      }),
    )
    expect(mockLogAuditEvent).toHaveBeenCalledWith(
      "ssa.recorded",
      { tool: "ismp_mssa", status: "completed" },
      "ssa",
      "ssa-1",
    )
  })
})
