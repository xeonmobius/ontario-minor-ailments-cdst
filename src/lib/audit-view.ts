/**
 * Turns audit log rows into plain words for the audit log screen.
 *
 * The log holds no patient information, so nothing here has to be hidden;
 * this only chooses how each event is described.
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
  /** For a MedsCheck signing: the fingerprint of the Acknowledgement that was produced. */
  fingerprint?: string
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
  "medscheck.forms_generated": "MedsCheck forms generated",
}

const PATIENT_SIGNATURE = {
  on_screen: "Patient signed on screen",
  on_paper: "Patient will sign the printed form with a pen",
}

const PHARMACIST_SIGNATURE = {
  on_screen: "Pharmacist signed on screen",
  on_paper: "Pharmacist signed on paper",
}

const MEDSCHECK_EVENT = "medscheck.forms_generated"

export function describeAuditEvent(row: AuditRow, actorName: string | null): DescribedAuditEvent {
  const metadata = row.metadata ?? {}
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
    const fingerprint = typeof metadata.acknowledgement_fingerprint === "string" ? metadata.acknowledgement_fingerprint : undefined
    return { ...base, details, fingerprint }
  }
  return { ...base, details: genericDetails(metadata) }
}

function genericDetails(metadata: Record<string, unknown>): string[] {
  return Object.entries(metadata)
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .map(([key, value]) => `${humanize(key)}: ${show(value)}`)
}

function show(value: unknown): string {
  if (typeof value === "object" && value !== null) {
    try {
      return JSON.stringify(value)
    } catch {
      return "—"
    }
  }
  return String(value)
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
