/**
 * Ministry wording and element names taken from the Pharmacists Worksheet
 * (4967-47E, 2022/11) template. Labels are the ministry's own captions.
 * `key` identifies the box in the app; `container` and `field` are the
 * element names the form expects in its data section.
 */
export interface MedsCheckOption {
  key: string
  container: string
  field: string
  label: string
}

/** "Patient Characteristics Contributing to the Need for the MedsCheck Service" */
export const MEDSCHECK_CHARACTERISTICS: readonly MedsCheckOption[] = [
  { key: "chronic", container: "chronic", field: "threeOrMoreChronicMeds", label: "3 or more chronic medications" },
  { key: "multipleAcute", container: "multipleAcute", field: "multipleAcuteConditions", label: "Multiple acute conditions and/or one or more chronic diseases" },
  { key: "medicationRegimen", container: "medicationRegimen", field: "medicationRegimenPrescriptionMeds", label: "Medication regimen that includes one or more non prescription medications" },
  { key: "naturalHealthRegimen", container: "naturalHealthRegimen", field: "medicationRegimenNaturalHealthProducts", label: "Medication regimen that includes one or more natural health products" },
  { key: "unaddressedSymptoms", container: "unaddressedSymptoms", field: "unaddressedSymptoms", label: "Symptoms that seem unaddressed by current pharmacotherapy" },
  { key: "potentialDrugProblem", container: "potentialDrugProblem", field: "potentialDrugTherapyProblem", label: "Potential drug therapy problem that may be prevented" },
  { key: "multiplePrescribers", container: "multiplePrescribers", field: "multiplePrescribers", label: "Multiple prescribers" },
  { key: "issues", container: "issues", field: "issuesRelatingToEarlyRefills", label: "Issues relating to early +/or late refills" },
  { key: "nonAdherence", container: "nonAdherence", field: "nonAdherence", label: "Non-adherence" },
  { key: "confused", container: "confused", field: "patientSeemsConfused", label: "Patient seems confused about medication regimen" },
  { key: "labMonitoring", container: "labMonitoring", field: "medicationsRoutineLaboratoryMonitoring", label: "Medication(s) that require routine laboratory monitoring" },
  { key: "abnormalResults", container: "abnormalResults", field: "adnormalLabResults", label: "Abnormal lab results (blood work, creatinine clearance, etc)" },
  { key: "plannedAdmission", container: "plannedAdmission", field: "plannedAdmissionToAHospital", label: "Planned admission to a hospital or other health institution (i.e. – long-term care facility)" },
  { key: "discharge", container: "discharge", field: "dischargeFromHospitalToCommunity", label: "Discharge/transition from hospital to community or other healthcare institution (i.e. – long-term care facility)" },
  { key: "initiating", container: "initiating", field: "initiatingCompliancePackaging", label: "Initiating compliance packaging" },
  { key: "unstableRenal", container: "unstableRenal", field: "unstableRenalFunction", label: "Known or suspected poor or unstable renal function" },
  { key: "unstableLiver", container: "unstableLiver", field: "unstableLiverFunction", label: "Known or suspected poor or unstable liver function" },
  { key: "other", container: "other", field: "other", label: "Other (Specify)" },
]

/** "Sources Consulted to conduct this MedsCheck service" */
export const MEDSCHECK_SOURCES: readonly MedsCheckOption[] = [
  { key: "pharmacyProfil", container: "pharmacyProfil", field: "threeOrMoreChronicMeds", label: "Pharmacy Profile" },
  { key: "physician", container: "physician", field: "threeOrMoreChronicMeds", label: "Physician / Nurse Practitioner" },
  { key: "patient", container: "patient", field: "threeOrMoreChronicMeds", label: "Patient" },
  { key: "caregiver", container: "caregiver", field: "threeOrMoreChronicMeds", label: "Caregiver / Agent" },
  { key: "anotherPharmacy", container: "anotherPharmacy", field: "threeOrMoreChronicMeds", label: "Another Pharmacy" },
  { key: "medicationPackages", container: "medicationPackages", field: "threeOrMoreChronicMeds", label: "Medication Packages" },
  { key: "lab", container: "lab", field: "threeOrMoreChronicMeds", label: "Laboratory / Test Values" },
  { key: "electronic", container: "electronic", field: "threeOrMoreChronicMeds", label: "Electronic Health Record" },
  { key: "hospital", container: "hospital", field: "threeOrMoreChronicMeds", label: "Hospital / Other Facility" },
  { key: "other", container: "other", field: "other", label: "Other (Specify)" },
]

/** "Checklist for Completeness" */
export const MEDSCHECK_CHECKLIST: readonly MedsCheckOption[] = [
  { key: "rXMeds", container: "rXMeds", field: "rXMedications", label: "Asked about Rx medications from other individuals, MD samples, pharmacies and care providers" },
  { key: "MedList", container: "MedList", field: "listOfMeds", label: "List of meds removed from home if applicable" },
  { key: "OTC", container: "OTC", field: "OTCProducts", label: "Asked about OTC products purchased or obtained from another individual (including specifically ASA)" },
  { key: "herbal", container: "herbal", field: "herbalOrNaturalHealthProducts", label: "Asked about herbal or natural health products purchased or obtained from another individual" },
  { key: "prompted", container: "prompted", field: "specificDosage", label: "Prompted for specific dosage forms which are often forgotten (ie/ inhalers, topicals, eye drops, nasal sprays, patches, injectables, etc.)" },
  { key: "anti", container: "anti", field: "antibiotics", label: "Asked about anti-infectives used in the last 3 months." },
  { key: "ref", container: "ref", field: "referencesAttachedNotes", label: "Referenced attached notes, results, references as appropriate" },
  { key: "circle", container: "circle", field: "circleOfCare", label: "Discussed circle of care, sharing information with other providers and the patient’s responsibility for providing accurate information" },
  { key: "anticipated", container: "anticipated", field: "anticipatedDateOfCompletion", label: "Discussed anticipated date of completion of patient’s MedsCheck Personal Medication Record (if not available at the time of the MedsCheck)" },
  { key: "relevant", container: "relevant", field: "clinicallyRelevantInformation", label: "Ensure clinically relevant information is documented and readily retrievable for continuity of care and for audit purposes" },
  { key: "other", container: "other", field: "other", label: "Other (Specify)" },
]

/** "Therapeutic Issues Identified" — the ministry's nine issue types, verbatim. */
export const MEDSCHECK_ISSUE_TYPES: readonly string[] = [
  "Therapeutic Duplication; drug may not be necessary",
  "Requires drug; patient needs additional drug therapy",
  "Sub-optimal response to a drug; drug is not working as well as needed",
  "Dosage too low",
  "Adverse drug reaction; possibly related to an allergy or a conflict with another medication or food, or a side effect",
  "Dangerously high dose; patient may, either accidentally or on purpose, be taking too much of the medication",
  "Non-compliance; patient is refusing to take the drug, or not taking it properly",
  "Prescription has been confirmed false or has been altered",
  "Other (outline symptom or condition not addressed)",
]
