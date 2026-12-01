import type { AdaptationData } from "@/types"
import {
  adaptationHasChange,
  csRenewalBlocked,
  renewalDaysSupplyError,
} from "./rules"

export interface AdaptationValidationIssue {
  /** Dotted path into `AdaptationData`, so the screen can point at the field. */
  field: string
  message: string
}

const hasText = (value: string) => value.trim() !== ""

/**
 * The generate-time gate. Every OCP-required element of an adaptation or
 * renewal must be present, and the College's hard limits must hold, before
 * either PDF can be produced. Returns every failure at once, not the first.
 */
export function validateAdaptation(data: AdaptationData): AdaptationValidationIssue[] {
  const issues: AdaptationValidationIssue[] = []
  const need = (field: string, message: string, ok: boolean) => {
    if (!ok) issues.push({ field, message })
  }
  const { original, patient, decision, notification } = data
  const isRenewal = decision.serviceType === "renewal"
  const isAdaptation = decision.serviceType === "adaptation"

  // Original prescription (OCP: the pharmacist must be in possession of the
  // prescription or have one of the permitted kinds of access to it).
  need("original.drugName", "The drug name is required", hasText(original.drugName))
  need("original.prescriberName", "The original prescriber's name is required", hasText(original.prescriberName))
  need(
    "original.prescriberContact",
    "One contact for the original prescriber (phone or fax) is required",
    hasText(original.prescriberContact),
  )
  need("original.dateWritten", "The date the prescription was written is required", hasText(original.dateWritten))
  need(
    "original.source",
    "Select how you have the original prescription (in hand, pharmacy copy, verbal confirmation, or medical record)",
    original.source !== null,
  )

  // Patient.
  need("patient.name", "The patient's name is required", hasText(patient.name))
  need("patient.address", "The patient's address is required", hasText(patient.address))

  if (isRenewal) {
    need(
      "decision.quantity",
      "The quantity to renew is required",
      decision.quantity !== null && Number.isFinite(decision.quantity) && decision.quantity > 0,
    )
    const daysSupply = decision.daysSupply
    need(
      "decision.daysSupply",
      daysSupply === null || !Number.isFinite(daysSupply)
        ? "The days supply this renewal covers is required"
        : renewalDaysSupplyError(daysSupply) ?? "",
      daysSupply !== null && Number.isFinite(daysSupply) && renewalDaysSupplyError(daysSupply) === null,
    )
    need(
      "decision.continuityRationale",
      "Explain why continuing therapy without a new prescriber assessment is safe",
      hasText(decision.continuityRationale),
    )
    if (original.isControlledSubstance) {
      need(
        "original.dateReceived",
        "A controlled-substance renewal is only possible within 2 years of the day the pharmacy received the prescription",
        !csRenewalBlocked(original.dateReceived, todayIso()),
      )
    }
  }

  if (isAdaptation) {
    need(
      "decision.changes",
      original.isControlledSubstance
        ? "Change at least one element of the prescription. The route of a controlled substance cannot be changed."
        : "Change at least one element of the prescription",
      adaptationHasChange(decision.changes) &&
        !(original.isControlledSubstance && decision.changes.some((c) => c.element === "route" && c.to.trim() !== "")),
    )
    need("decision.newDirections", "New directions for use are required", hasText(decision.newDirections))
    need("decision.changeRationale", "The rationale for the change is required", hasText(decision.changeRationale))
    need(
      "decision.monitoringPlan",
      "A follow-up and monitoring plan is required",
      hasText(decision.monitoringPlan),
    )
  }

  // Informed consent must be confirmed before prescribing.
  need("decision.consentConfirmed", "Confirm the patient's informed consent", decision.consentConfirmed)

  // Notification.
  need("notification.prescriberName", "The prescriber to notify is required", hasText(notification.prescriberName))
  need(
    "notification.prescriberContact",
    "One contact for the prescriber notification is required",
    hasText(notification.prescriberContact),
  )
  need(
    "notification.patientAdvised",
    "Confirm you advised the patient they may take this prescription to any pharmacy",
    notification.patientAdvised,
  )

  // The prescription document must carry the pharmacist's College number.
  need("pharmacistLicense", "Your College registration number is required (Settings → Profile)", hasText(data.pharmacistLicense))

  return issues
}

/**
 * The guideline's professional-judgement expectation, shown above step 1
 * until the pharmacist starts entering the review.
 */
export function eligibilityNote(data: AdaptationData): string | null {
  const started =
    hasText(data.original.drugName) ||
    hasText(data.patient.name) ||
    data.decision.consentConfirmed
  return started
    ? null
    : "Only adapt or renew if you have the knowledge and skill for this drug and condition, it is in the patient's best interest, and you have (or can access) the original prescription."
}

function todayIso(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
