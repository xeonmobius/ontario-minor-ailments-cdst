import type { IncidentCoreInput, PatientAgeRange } from "@/types/incidents"

export interface IncidentValidationIssue {
  field: string
  message: string
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const TIME_PATTERN = /^\d{2}:\d{2}(?::\d{2})?$/
const DIN_PATTERN = /^\d{8}$/

export function todayIsoToronto(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}

/**
 * Converts a YYYY-MM-DD date of birth to an anonymous NIDR age range bucket.
 * Never exposes the exact DOB.
 */
export function dobToAgeRange(dob: string, referenceDate = todayIsoToronto()): PatientAgeRange {
  if (!DATE_PATTERN.test(dob) || !DATE_PATTERN.test(referenceDate)) {
    return "unknown"
  }
  const [by, bm, bd] = dob.split("-").map(Number)
  const [ry, rm, rd] = referenceDate.split("-").map(Number)

  let age = ry - by
  if (rm < bm || (rm === bm && rd < bd)) {
    age -= 1
  }
  if (age < 0 || Number.isNaN(age)) return "unknown"
  if (age < 1) return "<1"
  if (age <= 12) return "1-12"
  if (age <= 17) return "13-17"
  if (age <= 64) return "18-64"
  if (age <= 79) return "65-79"
  return "80+"
}

export function validateIncident(
  input: IncidentCoreInput,
  today = todayIsoToronto(),
): IncidentValidationIssue[] {
  const issues: IncidentValidationIssue[] = []

  // 1. Date of incident
  if (!DATE_PATTERN.test(input.incidentDate)) {
    issues.push({ field: "incidentDate", message: "Date of incident is required (YYYY-MM-DD)." })
  } else if (input.incidentDate > today) {
    issues.push({ field: "incidentDate", message: "Date of incident cannot be in the future." })
  }

  // 2. Time of incident
  if (!TIME_PATTERN.test(input.incidentTime)) {
    issues.push({ field: "incidentTime", message: "Time of incident is required (HH:MM)." })
  }

  // 3. Patient DOB or age range
  const hasDob = Boolean(input.patientDob && DATE_PATTERN.test(input.patientDob))
  const hasAgeRange = Boolean(input.patientAgeRange)
  if (!hasDob && !hasAgeRange) {
    issues.push({
      field: "patientAgeRange",
      message: "Provide either a patient date of birth or an age range.",
    })
  } else if (input.patientDob && !DATE_PATTERN.test(input.patientDob)) {
    issues.push({ field: "patientDob", message: "Patient date of birth must be YYYY-MM-DD." })
  }

  // 4. Patient gender
  if (!input.patientGender) {
    issues.push({ field: "patientGender", message: "Patient gender is required." })
  }

  // 5. Type of incident
  if (!input.incidentType) {
    issues.push({ field: "incidentType", message: "Type of incident is required." })
  }

  // 6. Role of person who found the incident
  if (!input.discoveredByRole) {
    issues.push({
      field: "discoveredByRole",
      message: "Role of person who discovered the incident is required.",
    })
  }

  // 7. Prescriber role
  if (!input.prescriberRole) {
    issues.push({ field: "prescriberRole", message: "Prescriber role is required." })
  }

  // 8. Medication system stages involved
  if (input.stagesInvolved.length === 0) {
    issues.push({
      field: "stagesInvolved",
      message: "Select at least one medication system stage involved.",
    })
  }

  // 9. Medications involved
  if (input.medications.length === 0) {
    issues.push({
      field: "medications",
      message: "Add at least one medication involved.",
    })
  } else {
    input.medications.forEach((med, index) => {
      if (!med.drugName.trim()) {
        issues.push({
          field: `medications.${index}.drugName`,
          message: `Medication #${index + 1}: drug name is required.`,
        })
      }
      if (!med.strength.trim()) {
        issues.push({
          field: `medications.${index}.strength`,
          message: `Medication #${index + 1}: strength is required.`,
        })
      }
      if (med.din.trim() && !DIN_PATTERN.test(med.din.trim())) {
        issues.push({
          field: `medications.${index}.din`,
          message: `Medication #${index + 1}: DIN must be 8 digits.`,
        })
      }
    })
  }

  // 10. Route of administration
  if (!input.routeOfAdministration) {
    issues.push({
      field: "routeOfAdministration",
      message: "Route of administration is required.",
    })
  }

  // 11. Associated factors
  if (input.associatedFactors.length === 0) {
    issues.push({
      field: "associatedFactors",
      message: "Select at least one associated factor (or 'None of the above').",
    })
  } else if (
    input.associatedFactors.includes("none_of_the_above") &&
    input.associatedFactors.length > 1
  ) {
    issues.push({
      field: "associatedFactors",
      message: "'None of the above' cannot be combined with other associated factors.",
    })
  }

  // 12. Degree of harm (incidents only; omitted/NULL for near misses)
  if (input.eventKind === "incident" && !input.degreeOfHarm) {
    issues.push({
      field: "degreeOfHarm",
      message: "Degree of harm is required for medication incidents.",
    })
  } else if (input.eventKind === "near_miss" && input.degreeOfHarm !== null) {
    issues.push({
      field: "degreeOfHarm",
      message: "Degree of harm must be omitted for near misses.",
    })
  }

  // 13. Incident description
  if (!input.description.trim()) {
    issues.push({ field: "description", message: "Incident description is required." })
  }

  // 14. Contributing factors
  const hasCategories = input.contributingFactors.categories.length > 0
  const hasDetails = input.contributingFactors.details.trim().length > 0
  if (!hasCategories && !hasDetails) {
    issues.push({
      field: "contributingFactors",
      message: "Select at least one contributing factor or describe contributing factors.",
    })
  }

  // 15. Actions taken at pharmacy level
  if (!input.actionsTaken.trim()) {
    issues.push({
      field: "actionsTaken",
      message: "Actions taken at the pharmacy level are required.",
    })
  }

  return issues
}
