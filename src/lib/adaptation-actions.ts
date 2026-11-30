"use server"

import { requireAuth } from "@/lib/auth-guards"
import { createClient } from "@/lib/supabase/server"

export type AdaptationAuditInput = {
  serviceType: "renewal" | "adaptation"
  prescriberNotified: boolean
  /** SHA-256 of the notification PDF produced, as 64 lowercase hex characters. */
  notificationFingerprint: string
}

const FINGERPRINT = /^[0-9a-f]{64}$/

/**
 * Records in the tamper-evident audit log that an adaptation or renewal was
 * performed. Strict on purpose: exactly these three keys, or nothing is
 * written. Holds no patient information — the service type, whether the
 * prescriber is being notified, and the fingerprint of the notification PDF.
 */
export async function recordAdaptationPerformed(input: unknown): Promise<{ ok: boolean }> {
  const profile = await requireAuth()
  if (!profile.pharmacyId) return { ok: false }
  if (!isAuditInput(input)) return { ok: false }

  const supabase = await createClient()
  const { error } = await supabase.rpc("log_event", {
    p_event_type: "adaptation.performed",
    p_resource_type: null,
    p_resource_id: null,
    p_metadata: {
      service_type: input.serviceType,
      prescriber_notified: input.prescriberNotified ? "yes" : "no",
      notification_fingerprint: input.notificationFingerprint,
    },
  })
  return { ok: !error }
}

function isAuditInput(value: unknown): value is AdaptationAuditInput {
  if (typeof value !== "object" || value === null) return false
  const record = value as Record<string, unknown>
  const keys = Object.keys(record).sort()
  if (keys.length !== 3 || keys[0] !== "notificationFingerprint" || keys[1] !== "prescriberNotified" || keys[2] !== "serviceType") return false
  return (
    (record.serviceType === "renewal" || record.serviceType === "adaptation") &&
    typeof record.prescriberNotified === "boolean" &&
    typeof record.notificationFingerprint === "string" &&
    FINGERPRINT.test(record.notificationFingerprint)
  )
}
