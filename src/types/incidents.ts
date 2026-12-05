export type IncidentEventKind = "incident" | "near_miss"

export type PatientAgeRange =
  | "<1"
  | "1-12"
  | "13-17"
  | "18-64"
  | "65-79"
  | "80+"
  | "unknown"

export type PatientGender =
  | "female"
  | "male"
  | "non_binary"
  | "other"
  | "prefer_not_to_say"
  | "unknown"

export type IncidentType =
  | "wrong_drug"
  | "wrong_strength"
  | "wrong_dose"
  | "wrong_patient"
  | "wrong_quantity"
  | "dtp"

export type DiscoveredByRole = "pharmacist" | "technician" | "patient" | "other"

export type PrescriberRole =
  | "physician"
  | "pharmacist"
  | "nurse_practitioner"
  | "other"
  | "not_applicable"

export type MedicationStage =
  | "prescribing"
  | "order_entry"
  | "clinical_check"
  | "filling"
  | "final_check"
  | "counselling"

export type RouteOfAdministration =
  | "oral"
  | "topical"
  | "ophthalmic"
  | "otic"
  | "nasal"
  | "inhalation"
  | "subcutaneous"
  | "intramuscular"
  | "intravenous"
  | "rectal"
  | "vaginal"
  | "transdermal"
  | "sublingual"
  | "other"

export type AssociatedFactor =
  | "central_fill"
  | "compliance_packaging"
  | "compounded_medication"
  | "injection_by_pharmacy_professional"
  | "transition_of_care"
  | "none_of_the_above"

export type DegreeOfHarm =
  | "no_harm"
  | "mild_harm"
  | "moderate_harm"
  | "severe_harm"
  | "death"

export type ContributingFactorCategory =
  | "communication"
  | "workload_distractions"
  | "look_alike_sound_alike"
  | "technology_pms"
  | "staffing_training"
  | "patient_factors"
  | "environmental"
  | "other"

export interface IncidentMedication {
  drugName: string
  strength: string
  din: string
}

export interface ContributingFactors {
  categories: ContributingFactorCategory[]
  details: string
}

export interface IncidentCoreInput {
  eventKind: IncidentEventKind
  incidentDate: string
  incidentTime: string
  patientDob: string | null
  patientAgeRange: PatientAgeRange | null
  patientGender: PatientGender | ""
  incidentType: IncidentType | ""
  discoveredByRole: DiscoveredByRole | ""
  prescriberRole: PrescriberRole | ""
  stagesInvolved: MedicationStage[]
  medications: IncidentMedication[]
  routeOfAdministration: RouteOfAdministration | ""
  associatedFactors: AssociatedFactor[]
  degreeOfHarm: DegreeOfHarm | null
  description: string
  contributingFactors: ContributingFactors
  actionsTaken: string
}

export type IncidentLocalStatus = "open" | "under_review" | "closed"

export interface IncidentLocalDetailsInput {
  status: IncidentLocalStatus
  localReferenceCode: string
  internalNotes: string
  staffDebriefNotes: string
  isReliefEntry: boolean
  reliefStaffName: string
  reliefStaffRole: string
  reliefStaffLicense: string
}

export interface IncidentRecord extends IncidentCoreInput {
  id: string
  anonymousExportId: string
  pharmacyId: string
  schemaVersion: number
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
  local: IncidentLocalDetailsInput
}

export interface IncidentRevision {
  id: string
  incidentId: string
  pharmacyId: string
  actorId: string
  actorName?: string | null
  action: "created" | "updated"
  changedFields: string[]
  createdAt: string
}

export type CqiPlanStatus = "open" | "in_progress" | "completed" | "verified"

export interface CqiActionPlan {
  id: string
  pharmacyId: string
  title: string
  description: string
  rootCauseSummary: string
  assignedTo: string | null
  assignedToName?: string | null
  dueDate: string | null
  status: CqiPlanStatus
  verificationNotes: string
  linkedSsaId: string | null
  linkedIncidentIds: string[]
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
}

export interface CqiMeetingAttendee {
  userId?: string
  name: string
  role: string
}

export interface CqiMeetingActionItem {
  description: string
  linkedPlanId?: string
  ownerName?: string
  dueDate?: string
}

export interface CqiMeetingAgendaSections {
  noteTaker: string
  previousFollowUpNotes: string
  successesAndSafetyTips: string
  sharedWithTeam: boolean
}

export interface CqiMeeting {
  id: string
  pharmacyId: string
  meetingDate: string
  quarter: string
  attendees: CqiMeetingAttendee[]
  notes: string
  actionItems: CqiMeetingActionItem[]
  agendaSections: CqiMeetingAgendaSections
  reviewedIncidentIds: string[]
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
}

export type SsaTool = "ismp_mssa" | "pharmapod_pssa"
export type SsaStatus = "in_progress" | "completed"

export interface SafetySelfAssessment {
  id: string
  pharmacyId: string
  tool: SsaTool
  status: SsaStatus
  completedDate: string | null
  nextDueDate: string | null
  externalReference: string
  findingsSummary: string
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
}

export interface PharmacyMemberOption {
  userId: string
  fullName: string
  role: string
}
