/**
 * Pure, dependency-free PHI protection for the non-PHI Supabase `audit.log`.
 *
 * Enforces per-event metadata key allowlists, an explicit PHI key denylist,
 * value-level PHI pattern detection/redaction, staff email masking, and a 1 KB
 * serialized metadata cap across write, display, and CSV export paths.
 */

export const ALLOWED_METADATA_KEYS: Record<string, readonly string[]> = {
  "auth.login": ["method"],
  "auth.logout": [],
  "auth.login_failed": [],
  "auth.signup": ["pharmacy_name", "terms_version"],
  "auth.password_change": ["method"],
  "auth.email_change": ["old_email", "new_email"],
  "pharmacy.created": ["pharmacy_id", "pharmacy_name"],
  "pharmacy.updated": ["changed"],
  "pharmacy.switched": ["pharmacy_id"],
  "pharmacy.left": ["pharmacy_id"],
  "profile.updated": ["changed"],
  "team.invite_created": ["invite_email"],
  "team.invite_accepted": [],
  "assessment.opened": [],
  "pdf.generated": ["document_type"],
  "export.requested": ["format"],
  "consent.captured": ["consent_id", "statement_version", "capture_method"],
  "signature.applied": ["signature_id", "attestation_version"],
  "vaccination.administered": ["vaccination_id"],
  "adaptation.performed": ["service_type", "prescriber_notified", "notification_fingerprint"],
  "medscheck.forms_generated": ["patient_signature", "pharmacist_signature", "acknowledgement_fingerprint"],
  "incident.created": ["event_kind", "incident_type", "is_relief_entry"],
  "incident.updated": ["event_kind", "status", "is_relief_entry"],
  "cqi_plan.created": ["status"],
  "cqi_plan.updated": ["status"],
  "cqi_meeting.recorded": ["quarter"],
  "ssa.recorded": ["tool", "status"],
  "incident.export_requested": ["format"],
}

export const PHI_KEY_PATTERN =
  /patient|ohip|health_card|dob|birth|drug|medication|ailment|diagnosis|symptom|allerg|rationale|clinical_note|notes|signature_data|signer_name|lot_number|address|postal|phone|fax|mrn|hin/i

const EMAIL_ALLOWLIST_KEYS = new Set(["old_email", "new_email", "invite_email"])
const MAX_METADATA_BYTES = 1024

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const HEX_64_PATTERN = /^[0-9a-f]{64}$/
const OHIP_PATTERN = /\b\d{4}[-\s]?\d{3}[-\s]?\d{3}(\s?[A-Za-z]{2})?\b/
const DATA_IMAGE_PATTERN = /^data:image\//i
const PHONE_PATTERN = /(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\b\d{3})[-.\s]?\d{3}[-.\s]?\d{4}\b/
const DATE_PATTERN = /\b(?:19|20)\d{2}[-/](?:0[1-9]|1[0-2])[-/](?:0[1-9]|[12]\d|3[01])\b/
const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i

const utf8Encoder = new TextEncoder()

function utf8Length(text: string): number {
  return utf8Encoder.encode(text).length
}

/** Masks staff emails: `"jane.doe@pharmacy.ca"` -> `"j***@pharmacy.ca"`, `"a@b.ca"` -> `"*@b.ca"`. */
export function maskEmail(email: string): string {
  const trimmed = email.trim()
  const atIndex = trimmed.indexOf("@")
  if (atIndex === -1) return "***"

  const local = trimmed.slice(0, atIndex)
  const domain = trimmed.slice(atIndex + 1)
  if (!domain) return "***"
  if (local.length === 0) return `***@${domain}`
  if (local.length === 1) return `*@${domain}`
  return `${local[0]}***@${domain}`
}

/**
 * Returns true if `value` resembles PHI (OHIP number, phone number, DOB,
 * image data URL, or email on a non-email-allowlisted key).
 * Valid UUIDs, 64-hex fingerprints, and `*_version` dates are allowed.
 */
export function containsPhiPattern(value: string, key?: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return false

  if (UUID_PATTERN.test(trimmed) || HEX_64_PATTERN.test(trimmed)) {
    return false
  }

  if (DATA_IMAGE_PATTERN.test(trimmed)) return true
  if (OHIP_PATTERN.test(trimmed)) return true
  if (PHONE_PATTERN.test(trimmed)) return true

  const isVersionKey = key !== undefined && /_version$/i.test(key)
  if (!isVersionKey && DATE_PATTERN.test(trimmed)) return true

  const isEmailAllowlistedKey = key !== undefined && EMAIL_ALLOWLIST_KEYS.has(key)
  if (!isEmailAllowlistedKey && EMAIL_PATTERN.test(trimmed)) return true

  return false
}

function coerceValueToString(key: string, value: unknown): string | null {
  if (value === null || value === undefined) return null

  if (key === "changed" && Array.isArray(value)) {
    const joined = value
      .map((item) => (typeof item === "string" ? item.trim() : String(item ?? "").trim()))
      .filter(Boolean)
      .join(", ")
    return joined || null
  }

  if (Array.isArray(value)) {
    const joined = value
      .map((item) => (typeof item === "string" ? item.trim() : String(item ?? "").trim()))
      .filter(Boolean)
      .join(", ")
    return joined || null
  }

  if (typeof value === "object") {
    try {
      const json = JSON.stringify(value)
      return json || null
    } catch {
      return null
    }
  }

  const str = String(value)
  return str.length > 0 ? str : null
}

function enforceByteLimit(record: Record<string, string>): Record<string, string> {
  if (utf8Length(JSON.stringify(record)) <= MAX_METADATA_BYTES) {
    return record
  }

  const result: Record<string, string> = { ...record }
  const keys = Object.keys(result)

  // First try truncating the longest values from the end so small IDs survive.
  for (let i = keys.length - 1; i >= 0; i--) {
    if (utf8Length(JSON.stringify(result)) <= MAX_METADATA_BYTES) {
      return result
    }
    const key = keys[i]
    let val = result[key]
    while (val.length > 0 && utf8Length(JSON.stringify(result)) > MAX_METADATA_BYTES) {
      const over = utf8Length(JSON.stringify(result)) - MAX_METADATA_BYTES
      const cut = Math.max(1, Math.min(val.length, Math.ceil(over / 2)))
      val = val.slice(0, val.length - cut)
      result[key] = val
    }
    if (!result[key]) {
      delete result[key]
    }
  }

  // Fallback: drop remaining keys from the end if keys themselves exceed 1 KB.
  for (const key of Object.keys(result).reverse()) {
    if (utf8Length(JSON.stringify(result)) <= MAX_METADATA_BYTES) {
      break
    }
    delete result[key]
  }

  return result
}

/**
 * Sanitizes audit metadata before persisting via `log_event`:
 * - Enforces per-event allowlist (`ALLOWED_METADATA_KEYS`)
 * - Strips explicit PHI keys (`PHI_KEY_PATTERN`) unless explicitly allowlisted (e.g. `patient_signature` enum)
 * - Flattens `changed` arrays to comma-separated strings
 * - Drops keys whose values trigger `containsPhiPattern`
 * - Enforces the 1024-byte serialized JSON limit
 */
export function sanitizeAuditMetadataForWrite(
  eventType: string,
  metadata: Record<string, unknown> | null | undefined,
): Record<string, string> {
  if (!metadata || typeof metadata !== "object") return {}

  const allowedKeys = ALLOWED_METADATA_KEYS[eventType]
  if (!allowedKeys || allowedKeys.length === 0) return {}

  const allowedSet = new Set(allowedKeys)
  const out: Record<string, string> = {}

  for (const [key, rawValue] of Object.entries(metadata)) {
    if (!allowedSet.has(key)) continue
    if (typeof rawValue === "object" && rawValue !== null && !(key === "changed" && Array.isArray(rawValue))) {
      continue
    }

    const str = coerceValueToString(key, rawValue)
    if (str === null) continue
    if (containsPhiPattern(str, key)) continue

    out[key] = str
  }

  return enforceByteLimit(out)
}

/**
 * Sanitizes stored audit metadata for UI rendering and CSV export:
 * - For known event types, enforces `ALLOWED_METADATA_KEYS`
 * - For unknown future event types, strips any key matching `PHI_KEY_PATTERN`
 * - Masks staff emails (`old_email`, `new_email`, `invite_email`)
 * - Replaces any surviving PHI-patterned value with `"[REDACTED]"`
 */
export function sanitizeAuditMetadataForDisplay(
  eventType: string,
  metadata: Record<string, unknown> | null | undefined,
): Record<string, string> {
  if (!metadata || typeof metadata !== "object") return {}

  const allowedKeys = ALLOWED_METADATA_KEYS[eventType]
  const allowedSet = allowedKeys ? new Set(allowedKeys) : null
  const out: Record<string, string> = {}

  for (const [key, rawValue] of Object.entries(metadata)) {
    if (allowedSet !== null) {
      if (!allowedSet.has(key)) continue
    } else if (PHI_KEY_PATTERN.test(key)) {
      continue
    }

    const str = coerceValueToString(key, rawValue)
    if (str === null) continue

    if (EMAIL_ALLOWLIST_KEYS.has(key)) {
      out[key] = maskEmail(str)
    } else if (containsPhiPattern(str, key)) {
      out[key] = "[REDACTED]"
    } else {
      out[key] = str
    }
  }

  return out
}
