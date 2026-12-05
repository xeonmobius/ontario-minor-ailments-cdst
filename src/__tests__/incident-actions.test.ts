import { beforeEach, describe, expect, it, vi } from "vitest"
import { createIncidentAction, updateIncidentAction } from "@/lib/incidents/actions"
import type { IncidentCoreInput, IncidentLocalDetailsInput } from "@/types/incidents"

const mockInsertCalls: Array<{ table: string; payload: Record<string, unknown> }> = []
const mockUpdateCalls: Array<{ table: string; payload: Record<string, unknown> }> = []
const mockLogAuditEvent = vi.fn()

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}))

vi.mock("@/lib/auth-guards", () => ({
  requireAuth: async () => ({
    id: "user-1",
    pharmacyId: "pharm-1",
    activeRole: "pharmacist",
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
      insert: (payload: Record<string, unknown>) => {
        mockInsertCalls.push({ table, payload })
        return {
          select: () => ({
            single: async () => ({ data: { id: "inc-1" }, error: null }),
          }),
          then: undefined,
          error: null,
        }
      },
      update: (payload: Record<string, unknown>) => {
        mockUpdateCalls.push({ table, payload })
        return {
          eq: () => ({
            eq: async () => ({ error: null }),
          }),
        }
      },
      upsert: async (payload: Record<string, unknown>) => {
        mockUpdateCalls.push({ table, payload })
        return { error: null }
      },
    }),
  }),
}))

const validCore: IncidentCoreInput = {
  eventKind: "incident",
  incidentDate: "2026-12-01",
  incidentTime: "10:15",
  patientDob: null,
  patientAgeRange: "65-79",
  patientGender: "male",
  incidentType: "wrong_dose",
  discoveredByRole: "pharmacist",
  prescriberRole: "physician",
  stagesInvolved: ["filling", "final_check"],
  medications: [{ drugName: "Metformin", strength: "500 mg", din: "02242794" }],
  routeOfAdministration: "oral",
  associatedFactors: ["compliance_packaging"],
  degreeOfHarm: "mild_harm",
  description: "Dispensed BID instead of OD in blister pack.",
  contributingFactors: { categories: ["workload_distractions"], details: "Busy morning" },
  actionsTaken: "Corrected blister pack and followed up with patient.",
}

const validLocal: IncidentLocalDetailsInput = {
  status: "open",
  localReferenceCode: "LOC-001",
  internalNotes: "Discuss at Q4 CQI meeting",
  staffDebriefNotes: "Reviewed verification checklist",
  isReliefEntry: true,
  reliefStaffName: "Alex Relief",
  reliefStaffRole: "Pharmacist",
  reliefStaffLicense: "OCP-99887",
}

describe("incident server actions", () => {
  beforeEach(() => {
    mockInsertCalls.length = 0
    mockUpdateCalls.length = 0
    mockLogAuditEvent.mockReset()
  })

  it("rejects invalid incident missing degreeOfHarm without writing to DB", async () => {
    const res = await createIncidentAction({ ...validCore, degreeOfHarm: null }, validLocal)
    expect(res.ok).toBe(false)
    expect(mockInsertCalls).toHaveLength(0)
    expect(mockLogAuditEvent).not.toHaveBeenCalled()
  })

  it("separates core fields and local/relief fields and writes non-PHI audit event", async () => {
    const res = await createIncidentAction(validCore, validLocal)
    expect(res).toEqual({ ok: true, id: "inc-1" })

    const coreInsert = mockInsertCalls.find((c) => c.table === "incidents")
    const localInsert = mockInsertCalls.find((c) => c.table === "incident_local_details")
    const revisionInsert = mockInsertCalls.find((c) => c.table === "incident_revisions")

    expect(coreInsert?.payload.internal_notes).toBeUndefined()
    expect(coreInsert?.payload.relief_staff_name).toBeUndefined()
    expect(localInsert?.payload.is_relief_entry).toBe(true)
    expect(localInsert?.payload.relief_staff_name).toBe("Alex Relief")
    expect(revisionInsert?.payload.actor_id).toBe("user-1")

    expect(mockLogAuditEvent).toHaveBeenCalledWith(
      "incident.created",
      { event_kind: "incident", incident_type: "wrong_dose", is_relief_entry: "true" },
      "incident",
      "inc-1",
    )
  })

  it("forces degree_of_harm to null for near misses on update", async () => {
    const res = await updateIncidentAction(
      "inc-1",
      { ...validCore, eventKind: "near_miss", degreeOfHarm: "mild_harm" },
      validLocal,
    )
    expect(res).toEqual({ ok: true, id: "inc-1" })
    const coreUpdate = mockUpdateCalls.find((c) => c.table === "incidents")
    expect(coreUpdate?.payload.degree_of_harm).toBeNull()
  })
})
