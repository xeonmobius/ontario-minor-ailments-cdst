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

/**
 * Template fields the app deliberately never writes, each with its reason.
 * The completeness test fails if a fillable field is neither written by a
 * builder nor listed here.
 */
export interface LeftEmptyField {
  path: string
  label: string
  reason: string
}

const SIGNATURE = { label: "Signature", reason: "Read-only text box, not bound to data. Signed in Reader or by pen." } as const

export const LEFT_EMPTY: Record<"4975-47e" | "4967-47e" | "4968-47e" | "4976-47e", LeftEmptyField[]> = {
  "4975-47e": [
    { path: "page1.Header.TextField1", label: "Header text field", reason: "Internal bookmark target used by the form's own scripts." },
    { path: "page1.signature.patientsSignature", ...SIGNATURE },
    { path: "page1.signature.comments", label: "Comments", reason: "Optional free comment. Pharmacist adds it in Reader if needed." },
    { path: "page1.pharmacyInformation.address.email", label: "Pharmacy email", reason: "The app does not hold the pharmacy's email address." },
    { path: "page1.services.service.medsCheckFollowUp", label: "MedsCheck Follow-up", reason: "Not a MedsCheck Annual service." },
    { path: "page1.services.service.medsCheckDiabetesAnnual", label: "MedsCheck for Diabetes Annual", reason: "Not a MedsCheck Annual service." },
    { path: "page1.services.service.medsCheckDiabetes", label: "Diabetes Education Follow-up", reason: "Not a MedsCheck Annual service." },
    { path: "page1.services.service.medsCheckAtHome", label: "MedsCheck at Home", reason: "Not a MedsCheck Annual service." },
  ],
  "4967-47e": [
    { path: "page1.header.TextField1", label: "Header text field", reason: "Internal bookmark target used by the form's own scripts." },
    { path: "page1.patientInformation.medsCheckHome.consent.inspectiongrp.yes", label: "MedsCheck at Home consent", reason: "Applies to MedsCheck at Home only." },
    { path: "page1.patientInformation.medsCheckHome.consent.inspectiongrp.no", label: "MedsCheck at Home consent", reason: "Applies to MedsCheck at Home only." },
    { path: "page1.patientInformation.medsCheckHome.storageAreas", label: "Medication Storage Areas Reviewed", reason: "Applies to MedsCheck at Home only." },
    { path: "page1.patientInformation.medsCheckHome.observations", label: "Observations", reason: "Applies to MedsCheck at Home only." },
    { path: "page1.patientInformation.medsCheckHome.detailsOfProductsRemoved", label: "Details of Products removed from the home", reason: "Applies to MedsCheck at Home only." },
    { path: "page1.interview.patientHome.patient", label: "Interview at patient's home", reason: "MedsCheck Annual takes place in the pharmacy." },
    { path: "page1.interview.patientHome.unitNo", label: "Patient's home address", reason: "MedsCheck Annual takes place in the pharmacy." },
    { path: "page1.interview.patientHome.streetNo", label: "Patient's home address", reason: "MedsCheck Annual takes place in the pharmacy." },
    { path: "page1.interview.patientHome.streetName", label: "Patient's home address", reason: "MedsCheck Annual takes place in the pharmacy." },
    { path: "page1.interview.patientHome.poBox", label: "Patient's home address", reason: "MedsCheck Annual takes place in the pharmacy." },
    { path: "page1.interview.patientHome.city", label: "Patient's home address", reason: "MedsCheck Annual takes place in the pharmacy." },
    { path: "page1.interview.patientHome.province", label: "Patient's home address", reason: "MedsCheck Annual takes place in the pharmacy." },
    { path: "page1.interview.patientHome.postalCode", label: "Patient's home address", reason: "MedsCheck Annual takes place in the pharmacy." },
    { path: "page1.lifeStyleInformation.cessation.status", label: "Smoking Cessation status", reason: "Free text the pharmacist completes in Reader." },
    { path: "page2.sourcesConsulted.sourcesConsulted", label: "Sources consulted notes", reason: "Blank-captioned notes box. Pharmacist completes in Reader." },
    { path: "page2.therapeuticIssuesNotAddressed.notes", label: "Therapeutic issues notes", reason: "General notes box. Pharmacist completes in Reader." },
    { path: "page1.patientInformation.medsCheckHome.consent.inspectiongrp", label: "MedsCheck at Home consent", reason: "Applies to MedsCheck at Home only." },
    { path: "page2.currentMedication.medication.heading", label: "Medication row heading", reason: "Numbered by the form's own script when the row is created." },
    { path: "page2.clinicallyRelevantMedications.medication.heading", label: "Discontinued row heading", reason: "Numbered by the form's own script when the row is created." },
    { path: "page2.therapeuticIssuesNotAddressed.therapeuticIssue.heading", label: "Issue row heading", reason: "Numbered by the form's own script when the row is created." },
    { path: "page3.planForFollowUp.communicate.healthCareProvider1.heading", label: "Follow-up provider row heading", reason: "Numbered by the form's own script when the row is created." },
    { path: "page3.preparedBy.dateMedsCheckDocumentationComplete", label: "Date MedsCheck Documentation Completed", reason: "Set when documentation is finished, after the forms are signed. Pharmacist enters it in Reader." },
  ],
  "4968-47e": [
    { path: "page1.header.TextField1", label: "Header text field", reason: "Internal bookmark target used by the form's own scripts." },
  ],
  "4976-47e": [
    { path: "page1.Header.TextField1", label: "Header text field", reason: "Internal bookmark target used by the form's own scripts." },
    { path: "page1.issues.pharmacistFullName", label: "Pharmacist Name", reason: "Not bound to data; the form ignores written values." },
    { path: "page1.address.pages", label: "Pages", reason: "The pharmacist counts the pages being faxed." },
  ],
}

/**
 * Fields that sit inside a page area. They bind by bare name at the form
 * root, which is how the builder writes them (verified in Adobe Reader).
 * `writtenAs` is the path the completeness test should look for instead.
 */
type FormId = "4975-47e" | "4967-47e" | "4968-47e" | "4976-47e"

export const GLOBAL_BOUND: Partial<Record<FormId, { path: string; writtenAs: string }[]>> = {
  "4968-47e": [
    { path: "signature.pharmaName.signature.medsCheckName", writtenAs: "medsCheckName" },
    { path: "signature.pharmaName.signature.medsChecktelephoneNo", writtenAs: "medsChecktelephoneNo" },
    { path: "signature.pharmaName.signature.medsCheckFaxNumber", writtenAs: "medsCheckFaxNumber" },
    { path: "signature.pharmaName.signature.medsCheckDate", writtenAs: "medsCheckDate" },
  ],
}
