import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}))
vi.mock("@/lib/auth-guards", () => ({
  requireAuth: vi.fn(),
}))

import { logAuditEvent, getAuditLog } from "@/lib/audit-actions"
import { createClient } from "@/lib/supabase/server"

describe("logAuditEvent", () => {
  it("calls supabase rpc log_event with correct params", async () => {
    const mockRpc = vi.fn().mockResolvedValue({ data: "test-id", error: null })
    vi.mocked(createClient).mockResolvedValue({ rpc: mockRpc } as any)

    await logAuditEvent("auth.login", { method: "password" })

    expect(mockRpc).toHaveBeenCalledWith("log_event", {
      p_event_type: "auth.login",
      p_resource_type: null,
      p_resource_id: null,
      p_metadata: { method: "password" },
    })
  })

  it("strips disallowed/PHI keys and flattens changed arrays before rpc", async () => {
    const mockRpc = vi.fn().mockResolvedValue({ data: "test-id", error: null })
    vi.mocked(createClient).mockResolvedValue({ rpc: mockRpc } as any)

    await logAuditEvent("pharmacy.updated", {
      changed: ["name", "phone"],
      patient_name: "John Smith",
      ohip: "1234-567-890",
      unknown_key: "secret",
    })

    expect(mockRpc).toHaveBeenCalledWith("log_event", {
      p_event_type: "pharmacy.updated",
      p_resource_type: null,
      p_resource_id: null,
      p_metadata: { changed: "name, phone" },
    })
  })

  it("does not throw when rpc rejects", async () => {
    const mockRpc = vi.fn().mockRejectedValue(new Error("network fail"))
    vi.mocked(createClient).mockResolvedValue({ rpc: mockRpc } as any)

    await expect(logAuditEvent("auth.login")).resolves.toBeUndefined()
  })
})

describe("getAuditLog", () => {
  function mockAuditSupabase(opts: {
    userId?: string | null
    pharmacyId?: string | null
    isPlatformAdmin?: boolean
    profileData?: unknown
    rows?: unknown[]
    count?: number | null
  }) {
    const userId = opts.userId === undefined ? "u-1" : opts.userId

    const profilesSingle = vi.fn().mockResolvedValue({
      data: opts.profileData !== undefined
        ? opts.profileData
        : (opts.userId === null ? null : {
            pharmacy_id: opts.pharmacyId ?? "pharm-A",
            is_platform_admin: opts.isPlatformAdmin ?? false,
          }),
      error: null,
    })

    const auditEq = vi.fn()
    const auditIn = vi.fn()
    const auditGte = vi.fn()
    const auditLte = vi.fn()
    const auditRange = vi.fn()
    const resolvedRows = opts.rows ?? []
    const resolvedCount = opts.count ?? resolvedRows.length
    const auditBuilder = {
      data: resolvedRows,
      count: resolvedCount,
      error: null,
      range: auditRange,
      eq: auditEq,
      in: auditIn,
      gte: auditGte,
      lte: auditLte,
      then: (resolve: (v: { data: unknown[]; count: number; error: null }) => void) =>
        resolve({ data: resolvedRows, count: resolvedCount, error: null }),
    }
    auditRange.mockReturnValue(auditBuilder)
    auditEq.mockReturnValue(auditBuilder)
    auditIn.mockReturnValue(auditBuilder)
    auditGte.mockReturnValue(auditBuilder)
    auditLte.mockReturnValue(auditBuilder)

    const auditSelect = vi.fn().mockReturnValue({
      order: vi.fn().mockReturnValue(auditBuilder),
    })
    const auditFrom = vi.fn().mockReturnValue({ select: auditSelect })

    const profilesSelect = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({ single: profilesSingle }),
    })
    const profilesFrom = vi.fn().mockReturnValue({ select: profilesSelect })

    const supabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: userId === null ? null : { id: userId } },
        }),
      },
      from: profilesFrom,
      schema: vi.fn((schema: string) => {
        if (schema === "audit") return { from: auditFrom }
        return { from: profilesFrom }
      }),
    }

    vi.mocked(createClient).mockResolvedValue(supabase as any)

    return { supabase, auditSelect, auditRange, auditEq, auditIn, auditGte, auditLte }
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns empty rows and zero total when no authenticated user", async () => {
    mockAuditSupabase({ userId: null })
    const result = await getAuditLog({ limit: 50, offset: 0 })
    expect(result).toEqual({ rows: [], total: 0 })
  })

  it("returns empty rows and zero total when profile lookup fails", async () => {
    mockAuditSupabase({ userId: "u-1", profileData: null })
    const result = await getAuditLog({ limit: 50, offset: 0 })
    expect(result).toEqual({ rows: [], total: 0 })
  })

  it("filters by caller's pharmacy_id for non-admin", async () => {
    const { auditEq } = mockAuditSupabase({
      userId: "u-1",
      pharmacyId: "pharm-A",
      isPlatformAdmin: false,
    })
    await getAuditLog({ limit: 50, offset: 0 })
    expect(auditEq).toHaveBeenCalledWith("pharmacy_id", "pharm-A")
  })

  it("does not filter by pharmacy_id for platform admin", async () => {
    const { auditEq } = mockAuditSupabase({
      userId: "admin-1",
      pharmacyId: "pharm-A",
      isPlatformAdmin: true,
    })
    await getAuditLog({ limit: 50, offset: 0 })
    expect(auditEq).not.toHaveBeenCalled()
  })

  it("preserves range and exact count on the audit query", async () => {
    const { auditRange, auditSelect } = mockAuditSupabase({
      userId: "admin-1",
      isPlatformAdmin: true,
      rows: [{ id: "e-1" }],
      count: 42,
    })
    const result = await getAuditLog({ limit: 25, offset: 50 })
    expect(auditSelect).toHaveBeenCalledWith(expect.any(String), { count: "exact" })
    expect(auditRange).toHaveBeenCalledWith(50, 74)
    expect(result).toEqual({ rows: [{ id: "e-1" }], total: 42 })
  })

  it("applies category, actorId, and date filters", async () => {
    const { auditIn, auditEq, auditGte, auditLte, auditRange } = mockAuditSupabase({
      userId: "admin-1",
      isPlatformAdmin: true,
      rows: [{ id: "e-9" }],
      count: 1,
    })

    const result = await getAuditLog({
      category: "clinical",
      actorId: "u-1",
      fromDate: "2026-11-01",
      toDate: "2026-11-30",
      limit: 50,
      offset: 0,
    })

    expect(auditIn).toHaveBeenCalledWith("event_type", [
      "assessment.opened",
      "consent.captured",
      "signature.applied",
      "vaccination.administered",
      "adaptation.performed",
      "medscheck.forms_generated",
      "pdf.generated",
      "export.requested",
    ])
    expect(auditEq).toHaveBeenCalledWith("actor_id", "u-1")
    expect(auditGte).toHaveBeenCalledWith("created_at", "2026-11-01T04:00:00.000Z")
    expect(auditLte).toHaveBeenCalledWith("created_at", "2026-12-01T04:59:59.999Z")
    expect(auditRange).toHaveBeenCalledWith(0, 49)
    expect(result).toEqual({ rows: [{ id: "e-9" }], total: 1 })
  })
})
