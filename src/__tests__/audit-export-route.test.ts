import { beforeEach, describe, expect, it, vi } from "vitest"

const { requireRole, getAuditLog, logAuditEvent, createClient } = vi.hoisted(() => ({
  requireRole: vi.fn(),
  getAuditLog: vi.fn(),
  logAuditEvent: vi.fn(),
  createClient: vi.fn(),
}))

vi.mock("@/lib/auth-guards", () => ({ requireRole }))
vi.mock("@/lib/audit-actions", () => ({ getAuditLog, logAuditEvent }))
vi.mock("@/lib/supabase/server", () => ({ createClient }))

import { GET } from "@/app/api/audit/export/route"

describe("GET /api/audit/export", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requireRole.mockResolvedValue({ id: "owner-1", pharmacyId: "pharm-1", activeRole: "owner" })
    logAuditEvent.mockResolvedValue(undefined)
    createClient.mockResolvedValue({
      from: () => ({
        select: () => ({
          in: async () => ({
            data: [
              { id: "u-1", full_name: "Jane Doe" },
              { id: "u-bad", full_name: "=CMD('calc')" },
            ],
            error: null,
          }),
        }),
      }),
    })
  })

  it("requires owner role and passes parsed filters to getAuditLog", async () => {
    getAuditLog.mockResolvedValue({ rows: [], total: 0 })

    const req = new Request(
      "https://example.com/api/audit/export?category=clinical&actor=u-1&from=2026-11-01&to=2026-11-30",
    )
    const res = await GET(req)

    expect(requireRole).toHaveBeenCalledWith("owner")
    expect(getAuditLog).toHaveBeenCalledWith({
      category: "clinical",
      actorId: "u-1",
      fromDate: "2026-11-01",
      toDate: "2026-11-30",
      limit: 2000,
      offset: 0,
    })
    expect(logAuditEvent).toHaveBeenCalledWith("export.requested", { format: "csv" })
    expect(res.status).toBe(200)
    expect(res.headers.get("Content-Type")).toBe("text/csv; charset=utf-8")
    expect(res.headers.get("Content-Disposition")).toMatch(
      /^attachment; filename="audit-log-\d{4}-\d{2}-\d{2}\.csv"$/,
    )
  })

  it("ignores invalid category and date query params", async () => {
    getAuditLog.mockResolvedValue({ rows: [], total: 0 })

    const req = new Request(
      "https://example.com/api/audit/export?category=invalid&from=not-a-date&to=2026/11/30",
    )
    await GET(req)

    expect(getAuditLog).toHaveBeenCalledWith({
      category: undefined,
      actorId: undefined,
      fromDate: undefined,
      toDate: undefined,
      limit: 2000,
      offset: 0,
    })
  })

  it("strips/redacts PHI, masks staff emails, and neutralizes CSV formula injection", async () => {
    const fingerprint = "d".repeat(64)
    getAuditLog.mockResolvedValue({
      rows: [
        {
          id: "e-1",
          event_type: "auth.email_change",
          actor_id: "u-1",
          created_at: "2026-11-29T15:04:05+00:00",
          metadata: {
            old_email: "old.staff@pharmacy.ca",
            new_email: "new.staff@pharmacy.ca",
            patient_name: "John Smith",
            ohip: "1234-567-890",
          },
        },
        {
          id: "e-2",
          event_type: "pharmacy.created",
          actor_id: "u-bad",
          created_at: "2026-11-29T16:00:00+00:00",
          metadata: {
            pharmacy_name: "416-555-0199",
            dob: "1985-04-12",
          },
        },
        {
          id: "e-3",
          event_type: "=HYPERLINK(\"http://evil.com\")",
          actor_id: "u-1",
          created_at: "2026-11-29T16:30:00+00:00",
          metadata: {
            safe_ref: "1234-567-890 AB",
          },
        },
        {
          id: "e-4",
          event_type: "adaptation.performed",
          actor_id: "u-1",
          created_at: "2026-11-29T17:00:00+00:00",
          metadata: {
            service_type: "renewal",
            prescriber_notified: "yes",
            notification_fingerprint: fingerprint,
          },
        },
      ],
      total: 4,
    })

    const res = await GET(new Request("https://example.com/api/audit/export"))
    const csv = await res.text()

    expect(csv).not.toContain("old.staff@pharmacy.ca")
    expect(csv).not.toContain("new.staff@pharmacy.ca")
    expect(csv).not.toContain("John Smith")
    expect(csv).not.toContain("1234-567-890")
    expect(csv).not.toContain("416-555-0199")
    expect(csv).not.toContain("1985-04-12")

    expect(csv).toContain("o***@pharmacy.ca")
    expect(csv).toContain("n***@pharmacy.ca")
    expect(csv).toContain("[REDACTED]")
    expect(csv).toContain("'=CMD('calc')")
    expect(csv).toContain("'=HYPERLINK(")
    expect(csv).toContain("Prescription adapted or renewed")
    expect(csv).toContain("Service type: Renewal")
    expect(csv).toContain(fingerprint)
  })
})
