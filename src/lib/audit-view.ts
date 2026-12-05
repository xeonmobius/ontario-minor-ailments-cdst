import { sanitizeAuditMetadataForDisplay } from "@/lib/audit-sanitize"

/**
 * Turns audit log rows into plain words for the audit log screen and CSV export.
 *
 * All metadata is passed through `sanitizeAuditMetadataForDisplay` first so
 * PHI keys/values are stripped/redacted and staff emails are masked before rendering.
 */

export interface AuditRow {
  id: string
  event_type: string
  actor_id: string
  created_at: string
  metadata?: Record<string, unknown> | null
  resource_type?: string | null
  resource_id?: string | null
}

export interface DescribedAuditEvent {
  id: string
  who: string
  title: string
  /** One short sentence or "Key: value" line per detail. */
  details: string[]
  /** For MedsCheck or Adaptation signings: the SHA-256 fingerprint of the document produced. */
  fingerprint?: string
  /** Label shown above the fingerprint when present. */
  fingerprintLabel?: string
}

/** Every event type the app writes, in plain words. */
export const EVENT_TITLES: Record<string, string> = {
  "auth.login": "Signed in",
  "auth.logout": "Signed out",
  "auth.login_failed": "Sign-in failed",
  "auth.signup": "Account created",
  "auth.password_change": "Password changed",
  "auth.email_change": "Email changed",
  "pharmacy.created": "Pharmacy created",
  "pharmacy.updated": "Pharmacy settings changed",
  "pharmacy.switched": "Switched pharmacy",
  "pharmacy.left": "Left a pharmacy",
  "profile.updated": "Profile updated",
  "team.invite_created": "Team invitation sent",
  "team.invite_accepted": "Team invitation accepted",
  "assessment.opened": "Minor-ailments assessment opened",
  "pdf.generated": "PDF generated",
  "export.requested": "Export requested",
  "consent.captured": "Patient consent recorded",
  "signature.applied": "Pharmacist signature applied",
  "vaccination.administered": "Vaccination administered",
  "adaptation.performed": "Prescription adapted or renewed",
  "medscheck.forms_generated": "MedsCheck forms generated",
  "incident.created": "Incident or near miss recorded",
  "incident.updated": "Incident or near miss updated",
  "cqi_plan.created": "CQI action plan created",
  "cqi_plan.updated": "CQI action plan updated",
  "cqi_meeting.recorded": "Quarterly CQI meeting recorded",
  "ssa.recorded": "Safety Self-Assessment recorded",
  "incident.export_requested": "Incident records exported",
}

const PATIENT_SIGNATURE = {
  on_screen: "Patient signed on screen",
  on_paper: "Patient will sign the printed form with a pen",
}

const PHARMACIST_SIGNATURE = {
  on_screen: "Pharmacist signed on screen",
  on_paper: "Pharmacist signed on paper",
}

const ADAPTATION_SERVICE_TYPES: Record<string, string> = {
  renewal: "Service type: Renewal",
  adaptation: "Service type: Adaptation",
}

const ADAPTATION_PRESCRIBER_NOTIFIED: Record<string, string> = {
  yes: "Prescriber notified",
  true: "Prescriber notified",
  no: "Prescriber notification not required",
  false: "Prescriber notification not required",
}

const MEDSCHECK_EVENT = "medscheck.forms_generated"
const ADAPTATION_EVENT = "adaptation.performed"

export function describeAuditEvent(row: AuditRow, actorName: string | null): DescribedAuditEvent {
  const metadata = sanitizeAuditMetadataForDisplay(row.event_type, row.metadata)
  const base = {
    id: row.id,
    who: actorName ?? "Team member",
    title: EVENT_TITLES[row.event_type] ?? row.event_type,
  }

  if (row.event_type === MEDSCHECK_EVENT) {
    const details: string[] = []
    if (PATIENT_SIGNATURE[metadata.patient_signature as keyof typeof PATIENT_SIGNATURE]) {
      details.push(PATIENT_SIGNATURE[metadata.patient_signature as keyof typeof PATIENT_SIGNATURE])
    }
    if (PHARMACIST_SIGNATURE[metadata.pharmacist_signature as keyof typeof PHARMACIST_SIGNATURE]) {
      details.push(PHARMACIST_SIGNATURE[metadata.pharmacist_signature as keyof typeof PHARMACIST_SIGNATURE])
    }
    const fingerprint =
      typeof metadata.acknowledgement_fingerprint === "string"
        ? metadata.acknowledgement_fingerprint
        : undefined
    return {
      ...base,
      details,
      fingerprint,
      ...(fingerprint ? { fingerprintLabel: "Acknowledgement fingerprint" } : {}),
    }
  }

  if (row.event_type === ADAPTATION_EVENT) {
    const details: string[] = []
    if (metadata.service_type) {
      details.push(
        ADAPTATION_SERVICE_TYPES[metadata.service_type] ??
          `${humanize("service_type")}: ${metadata.service_type}`,
      )
    }
    if (metadata.prescriber_notified) {
      details.push(
        ADAPTATION_PRESCRIBER_NOTIFIED[metadata.prescriber_notified] ??
          `${humanize("prescriber_notified")}: ${metadata.prescriber_notified}`,
      )
    }
    const fingerprint =
      typeof metadata.notification_fingerprint === "string"
        ? metadata.notification_fingerprint
        : undefined
    return {
      ...base,
      details,
      fingerprint,
      ...(fingerprint ? { fingerprintLabel: "Notification fingerprint" } : {}),
    }
  }

  return { ...base, details: genericDetails(metadata) }
}

function genericDetails(metadata: Record<string, string>): string[] {
  return Object.entries(metadata)
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .map(([key, value]) => `${humanize(key)}: ${value}`)
}

/** `pharmacy_name` becomes `Pharmacy name`. */
function humanize(key: string): string {
  const words = key.replace(/[_-]+/g, " ").trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** Date and time in Ontario, whatever clock the server runs on. */
export function formatWhen(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString("en-CA", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Toronto" })
}
