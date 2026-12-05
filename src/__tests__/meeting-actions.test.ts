import { beforeEach, describe, expect, it, vi } from "vitest"
import { createCqiMeetingAction } from "@/lib/incidents/meeting-actions"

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
            single: async () => ({ data: { id: "mt-1" }, error: null }),
          }),
        }
      },
    }),
  }),
}))

describe("meeting-actions", () => {
  beforeEach(() => {
    mockInsert.mockReset()
    mockLogAuditEvent.mockReset()
  })

  it("requires at least one attendee", async () => {
    const res = await createCqiMeetingAction({
      meetingDate: "2026-12-04",
      quarter: "2026-Q4",
      attendees: [],
      notes: "Reviewed Q4 events",
      actionItems: [],
      reviewedIncidentIds: [],
    })
    expect(res.ok).toBe(false)
    expect(mockInsert).not.toHaveBeenCalled()
  })

  it("saves meeting, links reviewed incidents, and logs cqi_meeting.recorded", async () => {
    const res = await createCqiMeetingAction({
      meetingDate: "2026-12-04",
      quarter: "2026-Q4",
      attendees: [{ name: "Jane Doe", role: "owner" }],
      notes: "Discussed LASA shelf separation",
      actionItems: [{ description: "Add shelf dividers", ownerName: "Jane Doe" }],
      agendaSections: {
        noteTaker: "Jane Doe",
        previousFollowUpNotes: "Prior MSSA items on track",
        successesAndSafetyTips: "Zero wrong-patient catches this month",
        sharedWithTeam: true,
      },
      reviewedIncidentIds: ["inc-1"],
    })
    expect(res).toEqual({ ok: true, id: "mt-1" })
    expect(mockInsert).toHaveBeenCalledWith(
      "cqi_meetings",
      expect.objectContaining({
        agenda_sections: {
          noteTaker: "Jane Doe",
          previousFollowUpNotes: "Prior MSSA items on track",
          successesAndSafetyTips: "Zero wrong-patient catches this month",
          sharedWithTeam: true,
        },
      }),
    )
    expect(mockInsert).toHaveBeenCalledWith("cqi_meeting_incidents", [
      { meeting_id: "mt-1", incident_id: "inc-1" },
    ])
    expect(mockLogAuditEvent).toHaveBeenCalledWith(
      "cqi_meeting.recorded",
      { quarter: "2026-Q4" },
      "cqi_meeting",
      "mt-1",
    )
  })
})
