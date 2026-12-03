import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}))
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
  grantBetaAccess: vi.fn().mockResolvedValue(undefined),
}))
vi.mock("@/lib/audit-actions", () => ({
  logAuditEvent: vi.fn().mockResolvedValue(undefined),
}))
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}))
vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}))

import { signup } from "@/lib/auth-actions"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient, grantBetaAccess } from "@/lib/supabase/admin"
import { logAuditEvent } from "@/lib/audit-actions"
import { redirect } from "next/navigation"
import { BETA_CODE_WRONG } from "@/lib/beta-access"
import { LEGAL_VERSION, TERMS_REQUIRED_ERROR } from "@/lib/legal"

function mockClients(opts: {
  signUpError?: string | null
  signUpUser?: string | null
  hasSession?: boolean
  existingPharmacyId?: string | null
  pharmacyError?: string | null
  pharmacyId?: string | null
  memberError?: string | null
  profileError?: string | null
} = {}) {
  const calls: string[] = []
  let pharmacyInsertPayload: Record<string, unknown> | null = null

  const supabase = {
    auth: {
      signOut: vi.fn(() => {
        calls.push("auth:signOut")
        return Promise.resolve({ error: null })
      }),
      signUp: vi.fn(() => {
        calls.push("auth:signUp")
        return Promise.resolve({
          data: {
            user: opts.signUpUser === null ? null : { id: opts.signUpUser ?? "u-new" },
            session: opts.hasSession ? { access_token: "tok" } : null,
          },
          error: opts.signUpError ? { message: opts.signUpError } : null,
        })
      }),
    },
  }

  const admin = {
    from: vi.fn((table: string) => {
      calls.push(`from:${table}`)
      if (table === "pharmacies") {
        return {
          insert: vi.fn((payload: Record<string, unknown>) => {
            calls.push("insert:pharmacies")
            pharmacyInsertPayload = payload
            return {
              select: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: opts.pharmacyError
                    ? null
                    : { id: opts.pharmacyId ?? "ph-new-1" },
                  error: opts.pharmacyError ? { message: opts.pharmacyError } : null,
                }),
              })),
            }
          }),
        }
      }
      if (table === "pharmacy_members") {
        return {
          upsert: vi.fn(() => {
            calls.push("upsert:pharmacy_members")
            return Promise.resolve({
              error: opts.memberError ? { message: opts.memberError } : null,
            })
          }),
        }
      }
      if (table === "profiles") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: opts.existingPharmacyId
                  ? { pharmacy_id: opts.existingPharmacyId }
                  : null,
                error: null,
              }),
            })),
          })),
          upsert: vi.fn(() => {
            calls.push("upsert:profiles")
            return Promise.resolve({
              error: opts.profileError ? { message: opts.profileError } : null,
            })
          }),
        }
      }
      throw new Error(`unexpected table ${table}`)
    }),
  }

  vi.mocked(createClient).mockResolvedValue(supabase as never)
  vi.mocked(createAdminClient).mockReturnValue(admin as never)
  return {
    supabase,
    admin,
    calls,
    getPharmacyInsertPayload: () => pharmacyInsertPayload,
  }
}

function buildForm(overrides: Record<string, string> = {}) {
  const fd = new FormData()
  fd.set("accessCode", "TEST-CODE")
  fd.set("email", "owner@pharmacy.ca")
  fd.set("password", "correct-horse-1")
  fd.set("fullName", "Jane Owner")
  fd.set("pharmacyName", "Maple Pharmacy")
  fd.set("address", "123 Main St")
  fd.set("city", "Toronto")
  fd.set("postalCode", "M5V 2T6")
  fd.set("phone", "416-555-0100")
  fd.set("fax", "416-555-0101")
  fd.set("acceptTerms", "on")
  for (const [k, v] of Object.entries(overrides)) fd.set(k, v)
  return fd
}

describe("signup", () => {
  const prevBetaCode = process.env.BETA_ACCESS_CODE

  beforeEach(() => {
    vi.clearAllMocks()
    process.env.BETA_ACCESS_CODE = "TEST-CODE"
  })

  afterEach(() => {
    if (prevBetaCode === undefined) {
      delete process.env.BETA_ACCESS_CODE
    } else {
      process.env.BETA_ACCESS_CODE = prevBetaCode
    }
  })

  it("rejects a wrong beta access code before calling signUp", async () => {
    const { supabase } = mockClients()

    const result = await signup(null, buildForm({ accessCode: "WRONG" }))

    expect(result).toEqual({ error: BETA_CODE_WRONG })
    expect(supabase.auth.signOut).not.toHaveBeenCalled()
    expect(supabase.auth.signUp).not.toHaveBeenCalled()
    expect(redirect).not.toHaveBeenCalled()
  })

  it("rejects signup when terms are not accepted before calling signUp", async () => {
    const { supabase } = mockClients()
    const fd = buildForm()
    fd.delete("acceptTerms")

    const result = await signup(null, fd)

    expect(result).toEqual({ error: TERMS_REQUIRED_ERROR })
    expect(supabase.auth.signOut).not.toHaveBeenCalled()
    expect(supabase.auth.signUp).not.toHaveBeenCalled()
    expect(redirect).not.toHaveBeenCalled()
  })

  it("returns the auth error when supabase.auth.signUp fails", async () => {
    mockClients({ signUpError: "Database error saving new user" })

    const result = await signup(null, buildForm())

    expect(result).toEqual({ error: "Database error saving new user" })
    expect(redirect).not.toHaveBeenCalled()
  })

  it("signs out first, provisions via admin client, and returns email confirmation state when session is null", async () => {
    const { calls, getPharmacyInsertPayload } = mockClients({
      hasSession: false,
      pharmacyId: "ph-beta-1",
    })

    const result = await signup(null, buildForm())

    expect(calls.indexOf("auth:signOut")).toBeGreaterThan(-1)
    expect(calls.indexOf("auth:signUp")).toBeGreaterThan(calls.indexOf("auth:signOut"))
    expect(getPharmacyInsertPayload()).toMatchObject({
      name: "Maple Pharmacy",
      subscription_status: "inactive",
      subscription_tier: "basic",
      created_by: "u-new",
    })
    expect(calls.indexOf("upsert:pharmacy_members")).toBeGreaterThan(-1)
    expect(calls.indexOf("upsert:profiles")).toBeGreaterThan(
      calls.indexOf("upsert:pharmacy_members"),
    )
    expect(grantBetaAccess).toHaveBeenCalledWith("ph-beta-1")
    expect(logAuditEvent).toHaveBeenCalledWith("auth.signup", {
      pharmacy_name: "Maple Pharmacy",
      terms_version: LEGAL_VERSION,
    })
    expect(result).toEqual({
      success: true,
      email: "owner@pharmacy.ca",
      firstName: "Jane",
    })
    expect(redirect).not.toHaveBeenCalled()
  })

  it("redirects to /welcome when signUp returns an active session", async () => {
    mockClients({
      hasSession: true,
      pharmacyId: "ph-beta-2",
    })

    await signup(null, buildForm())

    expect(grantBetaAccess).toHaveBeenCalledWith("ph-beta-2")
    expect(redirect).toHaveBeenCalledWith("/welcome")
  })

  it("reuses an existing pharmacy created by handle_new_user instead of inserting a duplicate", async () => {
    const { calls } = mockClients({
      hasSession: false,
      existingPharmacyId: "ph-trigger-1",
    })

    await signup(null, buildForm())

    expect(calls).not.toContain("insert:pharmacies")
    expect(grantBetaAccess).toHaveBeenCalledWith("ph-trigger-1")
  })

  it("returns error and does not redirect when pharmacies insert fails", async () => {
    mockClients({ pharmacyError: "new row violates check constraint" })

    const result = await signup(null, buildForm())

    expect(result).toEqual({ error: "new row violates check constraint" })
    expect(grantBetaAccess).not.toHaveBeenCalled()
    expect(redirect).not.toHaveBeenCalled()
  })
})
