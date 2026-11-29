import type { MedsCheckData } from "@/types"

export interface MedsCheckValidationIssue {
  /** Dotted path into `MedsCheckData`, so the screen can point at the field. */
  field: string
  message: string
}

const PRESCRIPTION_MINIMUM = 3

const hasText = (value: string) => value.trim() !== ""

/** Only an image that came from the signature pad is accepted for the signature box. */
function isPngDataUrl(value: string): boolean {
  const header = value.slice(0, 22)
  return header.startsWith("data:image/png;base64,") && value.length > header.length
}

/**
 * The gate on the generate step. The four ministry forms are only
 * complete when every field here has a value.
 */
export function validateMedsCheck(data: MedsCheckData): MedsCheckValidationIssue[] {
  const issues: MedsCheckValidationIssue[] = []
  const need = (field: string, message: string, ok: boolean) => {
    if (!ok) issues.push({ field, message })
  }
  const { patient, provider } = data

  need("patient.lastName", "Patient last name is required", hasText(patient.lastName))
  need("patient.firstName", "Patient first name is required", hasText(patient.firstName))
  need("patient.dateOfBirth", "Patient date of birth is required", hasText(patient.dateOfBirth))
  need("patient.phone", "Patient phone number is required", hasText(patient.phone))
  need("patient.healthCardNumber", "Health card number is required (it prints on the Worksheet)", hasText(patient.healthCardNumber))
  need("provider.lastName", "Primary care provider last name is required", hasText(provider.lastName))
  need("provider.faxNumber", "Primary care provider fax number is required (the Notification is faxed there)", hasText(provider.faxNumber))
  need("pharmacistName", "Pharmacist name is required", hasText(data.pharmacistName))
  need("pharmacistLicense", "Pharmacist licence (OCP) number is required", hasText(data.pharmacistLicense))
  const signedOnScreen = data.patientSignature !== null && isPngDataUrl(data.patientSignature)
  need(
    "patientSignature",
    "The patient or agent must sign, or choose that they will sign the printed form",
    signedOnScreen || data.signatureOnPaper,
  )

  if (data.medications.length === 0) {
    issues.push({ field: "medications", message: "Add at least one medication" })
  }
  data.medications.forEach((med, index) => {
    need(`medications.${index}.name`, `Medication ${index + 1} has no name`, hasText(med.name))
  })

  const allergiesAnswered = hasText(data.allergies) || data.noKnownAllergies
  need(
    "allergies",
    "Enter known allergies and intolerances, or tick \"No known allergies or intolerances\"",
    allergiesAnswered,
  )

  return issues
}

/**
 * MedsCheck Annual is for patients on three or more prescription
 * medications for a chronic condition. Whether a patient meets that bar
 * is the pharmacist's judgement, so this warns and never blocks.
 * Only rows typed as prescriptions are counted; an untyped row is not
 * assumed to be one.
 */
export function eligibilityWarning(data: MedsCheckData): string | null {
  const prescriptions = data.medications.filter((med) => med.type === "rx").length
  return prescriptions >= PRESCRIPTION_MINIMUM
    ? null
    : "MedsCheck Annual requires three or more prescription medications for a chronic condition."
}
