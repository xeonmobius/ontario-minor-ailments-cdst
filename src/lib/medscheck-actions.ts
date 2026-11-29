"use server"

import { requireAuth } from "@/lib/auth-guards"
import { createClient } from "@/lib/supabase/server"

export type MedsCheckSigningInput = {
  /** How the patient or agent signed the Acknowledgement. */
  patientSignature: "on_screen" | "on_paper"
  /** SHA-256 of the Acknowledgement PDF that was produced, as 64 lowercase hex characters. */
  acknowledgementFingerprint: string
}

const FINGERPRINT = /^[0-9a-f]{64}$/
const SIGNING_METHODS = ["on_screen", "on_paper"] as const

/**
 * Records in the tamper-evident audit log that a MedsCheck review's forms
 * were generated, how each person signed, and the fingerprint of the signed
 * Acknowledgement.
 *
 * This is the one place a MedsCheck signing leaves a trace. It holds no
 * patient information on purpose: no name, no health card number, no
 * signature image, no medication. The signature image itself is patient data
 * and never leaves the browser.
 *
 * Unlike the older audit helper, a failed write is reported rather than
 * swallowed, so the pharmacist is told if the record was not made.
 */
export async function recordMedsCheckSigning(input: MedsCheckSigningInput): Promise<{ ok: boolean }> {
  const profile = await requireAuth()
  if (!profile.pharmacyId) return { ok: false }
  if (!isSigningInput(input)) return { ok: false }

  const supabase = await createClient()
  const { error } = await supabase.rpc("log_event", {
    p_event_type: "medscheck.forms_generated",
    p_resource_type: null,
    p_resource_id: null,
    p_metadata: {
      patient_signature: input.patientSignature,
      pharmacist_signature: "on_paper",
      acknowledgement_fingerprint: input.acknowledgementFingerprint,
    },
  })
  return { ok: !error }
}

/** Strict on purpose: this runs on the server with data that came from the browser. */
function isSigningInput(value: unknown): value is MedsCheckSigningInput {
  if (typeof value !== "object" || value === null) return false
  const record = value as Record<string, unknown>
  const keys = Object.keys(record).sort()
  if (keys.length !== 2 || keys[0] !== "acknowledgementFingerprint" || keys[1] !== "patientSignature") return false
  return (
    (SIGNING_METHODS as readonly unknown[]).includes(record.patientSignature) &&
    typeof record.acknowledgementFingerprint === "string" &&
    FINGERPRINT.test(record.acknowledgementFingerprint)
  )
}
