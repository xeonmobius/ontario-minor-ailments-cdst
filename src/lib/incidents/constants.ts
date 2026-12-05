import type {
  AssociatedFactor,
  ContributingFactorCategory,
  CqiPlanStatus,
  DegreeOfHarm,
  DiscoveredByRole,
  IncidentEventKind,
  IncidentLocalStatus,
  IncidentType,
  MedicationStage,
  PatientAgeRange,
  PatientGender,
  PrescriberRole,
  RouteOfAdministration,
  SsaTool,
} from "@/types/incidents"

export interface LabeledOption<T extends string> {
  value: T
  label: string
}

export const EVENT_KIND_OPTIONS: LabeledOption<IncidentEventKind>[] = [
  { value: "incident", label: "Medication Incident" },
  { value: "near_miss", label: "Near Miss" },
]

export const PATIENT_AGE_RANGE_OPTIONS: LabeledOption<PatientAgeRange>[] = [
  { value: "<1", label: "Under 1 year" },
  { value: "1-12", label: "1–12 years" },
  { value: "13-17", label: "13–17 years" },
  { value: "18-64", label: "18–64 years" },
  { value: "65-79", label: "65–79 years" },
  { value: "80+", label: "80+ years" },
  { value: "unknown", label: "Unknown" },
]

export const PATIENT_GENDER_OPTIONS: LabeledOption<PatientGender>[] = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "non_binary", label: "Non-binary" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
  { value: "unknown", label: "Unknown" },
]

export const INCIDENT_TYPE_OPTIONS: LabeledOption<IncidentType>[] = [
  { value: "wrong_drug", label: "Wrong drug" },
  { value: "wrong_strength", label: "Wrong strength / concentration" },
  { value: "wrong_dose", label: "Wrong dose / frequency" },
  { value: "wrong_patient", label: "Wrong patient" },
  { value: "wrong_quantity", label: "Wrong quantity" },
  { value: "dtp", label: "Drug therapy problem (DTP)" },
]

export const DISCOVERED_BY_ROLE_OPTIONS: LabeledOption<DiscoveredByRole>[] = [
  { value: "pharmacist", label: "Pharmacist" },
  { value: "technician", label: "Pharmacy technician" },
  { value: "patient", label: "Patient / caregiver" },
  { value: "other", label: "Other" },
]

export const PRESCRIBER_ROLE_OPTIONS: LabeledOption<PrescriberRole>[] = [
  { value: "physician", label: "Physician" },
  { value: "pharmacist", label: "Pharmacist" },
  { value: "nurse_practitioner", label: "Nurse practitioner" },
  { value: "other", label: "Other prescriber" },
  { value: "not_applicable", label: "Not applicable (OTC / DTP)" },
]

export const MEDICATION_STAGE_OPTIONS: LabeledOption<MedicationStage>[] = [
  { value: "prescribing", label: "Prescribing" },
  { value: "order_entry", label: "Order entry" },
  { value: "clinical_check", label: "Clinical check" },
  { value: "filling", label: "Filling / preparation" },
  { value: "final_check", label: "Final check" },
  { value: "counselling", label: "Counselling / pickup" },
]

export const ROUTE_OPTIONS: LabeledOption<RouteOfAdministration>[] = [
  { value: "oral", label: "Oral" },
  { value: "topical", label: "Topical" },
  { value: "ophthalmic", label: "Ophthalmic" },
  { value: "otic", label: "Otic" },
  { value: "nasal", label: "Nasal" },
  { value: "inhalation", label: "Inhalation" },
  { value: "subcutaneous", label: "Subcutaneous" },
  { value: "intramuscular", label: "Intramuscular" },
  { value: "intravenous", label: "Intravenous" },
  { value: "rectal", label: "Rectal" },
  { value: "vaginal", label: "Vaginal" },
  { value: "transdermal", label: "Transdermal" },
  { value: "sublingual", label: "Sublingual" },
  { value: "other", label: "Other" },
]

export const ASSOCIATED_FACTOR_OPTIONS: LabeledOption<AssociatedFactor>[] = [
  { value: "central_fill", label: "Central fill" },
  { value: "compliance_packaging", label: "Compliance packaging" },
  { value: "compounded_medication", label: "Compounded medication" },
  { value: "injection_by_pharmacy_professional", label: "Injection by pharmacy professional" },
  { value: "transition_of_care", label: "Transition of care" },
  { value: "none_of_the_above", label: "None of the above" },
]

export const DEGREE_OF_HARM_OPTIONS: LabeledOption<DegreeOfHarm>[] = [
  { value: "no_harm", label: "No harm" },
  { value: "mild_harm", label: "Mild harm" },
  { value: "moderate_harm", label: "Moderate harm" },
  { value: "severe_harm", label: "Severe harm" },
  { value: "death", label: "Death" },
]

export const CONTRIBUTING_FACTOR_OPTIONS: LabeledOption<ContributingFactorCategory>[] = [
  { value: "communication", label: "Communication breakdown" },
  { value: "workload_distractions", label: "Workload / interruptions / distractions" },
  { value: "look_alike_sound_alike", label: "Look-alike / sound-alike (LASA)" },
  { value: "technology_pms", label: "Technology / PMS workflow" },
  { value: "staffing_training", label: "Staffing / training" },
  { value: "patient_factors", label: "Patient factors / history gap" },
  { value: "environmental", label: "Environmental (lighting, noise, layout)" },
  { value: "other", label: "Other" },
]

export const LOCAL_STATUS_OPTIONS: LabeledOption<IncidentLocalStatus>[] = [
  { value: "open", label: "Open" },
  { value: "under_review", label: "Under review" },
  { value: "closed", label: "Closed" },
]

export const CQI_PLAN_STATUS_OPTIONS: LabeledOption<CqiPlanStatus>[] = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "verified", label: "Verified" },
]

export const SSA_TOOL_OPTIONS: LabeledOption<SsaTool>[] = [
  { value: "ismp_mssa", label: "ISMP Canada MSSA" },
  { value: "pharmapod_pssa", label: "Pharmapod PSSA" },
]

export function labelFor<T extends string>(options: readonly LabeledOption<T>[], value: string | null | undefined): string {
  if (!value) return "—"
  return options.find((o) => o.value === value)?.label ?? value
}
