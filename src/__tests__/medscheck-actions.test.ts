import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("@/lib/auth-guards", () => ({ requireAuth: vi.fn() }))

import { recordMedsCheckSigning } from "@/lib/medscheck-actions"
import { createClient } from "@/lib/supabase/server"
import { requireAuth } from "@/lib/auth-guards"

const FINGERPRINT = "a".repeat(64)
const rpc = vi.fn()

beforeEach(() => {
  rpc.mockReset()
  rpc.mockResolvedValue({ data: "event-id", error: null })
  vi.mocked(createClient).mockResolvedValue({ rpc } as never)
  vi.mocked(requireAuth).mockResolvedValue({ id: "u-1", pharmacyId: "p-1" } as never)
})

describe("recordMedsCheckSigning", () => {
  it("writes one audit event holding how each person signed and the fingerprint of the signed form", async () => {
    const result = await recordMedsCheckSigning({ patientSignature: "on_screen", acknowledgementFingerprint: FINGERPRINT })
    expect(result).toEqual({ ok: true })
    expect(rpc).toHaveBeenCalledWith("log_event", {
      p_event_type: "medscheck.forms_generated",
      p_resource_type: null,
      p_resource_id: null,
      p_metadata: { patient_signature: "on_screen", pharmacist_signature: "on_paper", acknowledgement_fingerprint: FINGERPRINT },
    })
  })

  it("records a pen signature on paper as on_paper", async () => {
    await recordMedsCheckSigning({ patientSignature: "on_paper", acknowledgementFingerprint: FINGERPRINT })
    expect(rpc.mock.calls[0][1].p_metadata.patient_signature).toBe("on_paper")
  })

  it.each([
    ["a fingerprint that is not 64 hex characters", { patientSignature: "on_screen", acknowledgementFingerprint: "nothex" }],
    ["an unknown signing method", { patientSignature: "verbal", acknowledgementFingerprint: FINGERPRINT }],
    ["a patient name smuggled into the input", { patientSignature: "on_screen", acknowledgementFingerprint: FINGERPRINT, patientName: "Jane Smith" }],
    ["a signature image smuggled into the input", { patientSignature: "on_screen", acknowledgementFingerprint: FINGERPRINT, signatureImage: "data:image/png;base64,AAAA" }],
  ])("refuses %s and writes nothing", async (_name, input) => {
    expect(await recordMedsCheckSigning(input as never)).toEqual({ ok: false })
    expect(rpc).not.toHaveBeenCalled()
  })

  it("reports failure instead of throwing when the audit write fails", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "type does not exist" } })
    expect(await recordMedsCheckSigning({ patientSignature: "on_screen", acknowledgementFingerprint: FINGERPRINT })).toEqual({ ok: false })
  })

  it("writes nothing for a pharmacist without a pharmacy", async () => {
    vi.mocked(requireAuth).mockResolvedValue({ id: "u-1", pharmacyId: null } as never)
    expect(await recordMedsCheckSigning({ patientSignature: "on_screen", acknowledgementFingerprint: FINGERPRINT })).toEqual({ ok: false })
    expect(rpc).not.toHaveBeenCalled()
  })
})
