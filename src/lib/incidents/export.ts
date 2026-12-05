import { dobToAgeRange } from "@/lib/incidents/validate"
import type {
  CqiActionPlan,
  CqiMeeting,
  IncidentRecord,
  SafetySelfAssessment,
} from "@/types/incidents"

const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/

function csvCell(value: string): string {
  const neutralized = FORMULA_PREFIX_PATTERN.test(value) ? `'${value}` : value
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`
  }
  return neutralized
}

export interface NidrAnonymousRecord {
  anonymousExportId: string
  schemaVersion: number
  eventKind: IncidentRecord["eventKind"]
  incidentDate: string
  incidentTime: string
  patientAgeRange: string
  patientGender: string
  incidentType: string
  discoveredByRole: string
  prescriberRole: string
  stagesInvolved: string[]
  medications: IncidentRecord["medications"]
  routeOfAdministration: string
  associatedFactors: string[]
  degreeOfHarm: string | null
  description: string
  contributingFactors: IncidentRecord["contributingFactors"]
  actionsTaken: string
}

/**
 * Phase 2 NIDR anonymous projection:
 * - Uses anonymousExportId (never internal id or pharmacyId)
 * - Converts patientDob -> patientAgeRange (never exposes DOB)
 * - Strips createdBy, updatedBy, and all incident_local_details fields
 */
export function toNidrAnonymousRecord(incident: IncidentRecord): NidrAnonymousRecord {
  const ageRange =
    incident.patientAgeRange ??
    (incident.patientDob ? dobToAgeRange(incident.patientDob, incident.incidentDate) : "unknown")

  return {
    anonymousExportId: incident.anonymousExportId,
    schemaVersion: incident.schemaVersion,
    eventKind: incident.eventKind,
    incidentDate: incident.incidentDate,
    incidentTime: incident.incidentTime,
    patientAgeRange: ageRange,
    patientGender: incident.patientGender,
    incidentType: incident.incidentType,
    discoveredByRole: incident.discoveredByRole,
    prescriberRole: incident.prescriberRole,
    stagesInvolved: [...incident.stagesInvolved],
    medications: incident.medications.map((m) => ({ ...m })),
    routeOfAdministration: incident.routeOfAdministration,
    associatedFactors: [...incident.associatedFactors],
    degreeOfHarm: incident.eventKind === "near_miss" ? null : incident.degreeOfHarm,
    description: incident.description,
    contributingFactors: {
      categories: [...incident.contributingFactors.categories],
      details: incident.contributingFactors.details,
    },
    actionsTaken: incident.actionsTaken,
  }
}

export interface OffboardingExportBundle {
  exportedAt: string
  pharmacyId: string
  incidents: IncidentRecord[]
  cqiActionPlans: CqiActionPlan[]
  cqiMeetings: CqiMeeting[]
  safetySelfAssessments: SafetySelfAssessment[]
}

export function serializeOffboardingJson(bundle: OffboardingExportBundle): string {
  return JSON.stringify(bundle, null, 2)
}

export function serializeOffboardingCsv(bundle: OffboardingExportBundle): string {
  const header = [
    "RecordType",
    "Id",
    "Date",
    "KindOrTool",
    "Status",
    "Summary",
    "DetailsJson",
  ]
  const lines = [header.map(csvCell).join(",")]

  for (const inc of bundle.incidents) {
    lines.push(
      [
        "incident",
        inc.id,
        inc.incidentDate,
        inc.eventKind,
        inc.local.status,
        inc.description,
        JSON.stringify(inc),
      ]
        .map(csvCell)
        .join(","),
    )
  }

  for (const plan of bundle.cqiActionPlans) {
    lines.push(
      [
        "cqi_action_plan",
        plan.id,
        plan.dueDate ?? "",
        "cqi_plan",
        plan.status,
        plan.title,
        JSON.stringify(plan),
      ]
        .map(csvCell)
        .join(","),
    )
  }

  for (const mt of bundle.cqiMeetings) {
    lines.push(
      [
        "cqi_meeting",
        mt.id,
        mt.meetingDate,
        mt.quarter,
        "recorded",
        mt.notes,
        JSON.stringify(mt),
      ]
        .map(csvCell)
        .join(","),
    )
  }

  for (const ssa of bundle.safetySelfAssessments) {
    lines.push(
      [
        "safety_self_assessment",
        ssa.id,
        ssa.completedDate ?? "",
        ssa.tool,
        ssa.status,
        ssa.findingsSummary,
        JSON.stringify(ssa),
      ]
        .map(csvCell)
        .join(","),
    )
  }

  return lines.join("\r\n")
}
