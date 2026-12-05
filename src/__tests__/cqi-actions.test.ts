import { beforeEach, describe, expect, it, vi } from "vitest"
import { createCqiPlanAction, updateCqiPlanStatusAction } from "@/lib/incidents/cqi-actions"

const mockInsert = vi.fn()
const mockUpdate = vi.fn()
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
            single: async () => ({ data: { id: "plan-1" }, error: null }),
          }),
        }
      },
      update: (payload: unknown) => {
        mockUpdate(table, payload)
        return {
          eq: () => ({
            eq: async () => ({ error: null }),
          }),
        }
      },
    }),
  }),
}))

describe("cqi-actions", () => {
  beforeEach(() => {
    mockInsert.mockReset()
    mockUpdate.mockReset()
    mockLogAuditEvent.mockReset()
  })

  it("requires a title before inserting", async () => {
    const res = await createCqiPlanAction({
      title: "  ",
      description: "",
      rootCauseSummary: "",
      assignedTo: null,
      dueDate: null,
      status: "open",
      verificationNotes: "",
      linkedSsaId: null,
      linkedIncidentIds: [],
    })
    expect(res.ok).toBe(false)
    expect(mockInsert).not.toHaveBeenCalled()
  })

  it("creates a CQI plan, links incidents, and logs cqi_plan.created", async () => {
    const res = await createCqiPlanAction({
      title: "Add tall-man lettering",
      description: "Relabel bins",
      rootCauseSummary: "LASA packaging",
      assignedTo: "user-2",
      dueDate: "2026-12-31",
      status: "open",
      verificationNotes: "",
      linkedSsaId: null,
      linkedIncidentIds: ["inc-1", "inc-2"],
    })
    expect(res).toEqual({ ok: true, id: "plan-1" })
    expect(mockInsert).toHaveBeenCalledWith("cqi_action_plan_incidents", [
      { plan_id: "plan-1", incident_id: "inc-1" },
      { plan_id: "plan-1", incident_id: "inc-2" },
    ])
    expect(mockLogAuditEvent).toHaveBeenCalledWith(
      "cqi_plan.created",
      { status: "open" },
      "cqi_plan",
      "plan-1",
    )
  })

  it("updates status and logs cqi_plan.updated", async () => {
    const res = await updateCqiPlanStatusAction("plan-1", "verified", "Checked 20 fills")
    expect(res).toEqual({ ok: true })
    expect(mockLogAuditEvent).toHaveBeenCalledWith(
      "cqi_plan.updated",
      { status: "verified" },
      "cqi_plan",
      "plan-1",
    )
  })
})
