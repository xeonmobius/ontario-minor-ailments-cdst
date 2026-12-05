export interface RxOption {
  drug: string
  dose: string
  notes: string
}

export interface Ailment {
  id: string
  name: string
  slug: string
  symptoms: string[]
  redFlags: string[]
  rxOptions: RxOption[]
  nonRx: string[]
  followUp: string
}

export interface PatientInfo {
  name: string
  dob: string
  sex: string
  address: string
  city: string
  postalCode: string
  phone: string
  doctorName: string
  doctorPhone: string
  doctorFax: string
  doctorAddress: string
  encounterType: string
}

export interface PharmacyDefaults {
  pharmacyName: string
  address: string
  city: string
  province: string
  postalCode: string
  phone: string
  fax: string
  pharmacistName: string
  provincialLicense: string
  registrationNumber: string
}

export interface SelectedRx extends RxOption {
  sig: string
  quantity: string
  refills: string
  duration: string
}

export interface SigDefault {
  sig: string
  quantity: string
  refills: string
  duration: string
}

export interface PatientIdentity {
  name: string
  dob: string
}

// Digital consent capture (roadmap #3). The patient/SDM authorisation captured
// at the counter immediately before the document is produced. The captured
// stroke signature (signatureDataUrl) is PHI baked onto the PDF client-side and,
// when fly.io is live, persisted via saveConsentAction — never to Supabase.
export type SignerRelationship = "self" | "parent" | "guardian" | "sdm"
export type CaptureMethod = "signature" | "verbal_attested"

export interface ConsentCapture {
  consentToAssess: boolean
  consentToRecord: boolean
  consentToFollowup: boolean
  statementVersion: string
  signerName: string
  signerRelationship: SignerRelationship
  signatureDataUrl: string | null
  captureMethod: CaptureMethod
  capturedAt: string
  // Vaccination consent variant (roadmap #22). The discriminator selects which
  // statement set the captured consent belongs to; consentToVaccinate carries
  // the vaccination-specific informed-consent-to-administer flag. Both default
  // for the minor-ailments path, so existing call sites are unchanged.
  consentType?: "minor_ailments" | "vaccination"
  consentToVaccinate?: boolean
}

export interface RecalledSig {
  drug: string
  sig: string
  quantity: string
  refills: string
  duration: string
  prescribedAt: string
}

// Pharmacist e-signature (roadmap #11). The enrolled per-pharmacist credential
// is PHI (a biometric stroke) persisted on fly.io only; the per-act signing
// state carries the attestation + stroke through the terminal step to the PDF.
// The stroke is baked onto the PDF client-side so the printed/e-faxed document
// is print-ready in-session; persistence + per-act binding light up with the
// PHI_PERSIST_ENABLED flag (Phase 2) and no further code change.
export type SignatureDocumentType = "prescription" | "referral"

export interface PharmacistSignature {
  id: string
  pharmacistId: string
  signatureDataUrl: string
  enrolledAt: string
  attestationVersion: string
}

export interface PharmacistSigningState {
  attested: boolean
  signatureDataUrl: string | null
  attestationVersion: string
  signedAt: string | null
  saveAsCredential: boolean
}

export interface AssessmentData {
  ailment: Ailment
  patient: PatientInfo
  redFlagsChecked: string[]
  hasRedFlag: boolean
  assessmentNotes: string
  selectedRx: SelectedRx | null
  dateOfAssessment: string
}

// Vaccination administration workflow (roadmap #22). A second, parallel clinical
// workflow distinct from the minor-ailments assessment. The administration
// record (vaccine, lot, expiry, site, route, dose) and the withhold/refer
// outcome are clinical data about a specific patient persisted to fly.io only;
// the non-PHI stock count lives on Supabase. See src/lib/vaccines/catalog.ts.
export type AdministrationRoute = "IM" | "SC" | "ID" | "intranasal" | "oral"
export type AdministrationSite =
  | "left_deltoid"
  | "right_deltoid"
  | "left_vastus_lateralis"
  | "right_vastus_lateralis"
  | "left_arm"
  | "right_arm"
  | "nasal"
  | "oral"
  | "other"

export interface VaccinationAdministration {
  vaccineId: string
  vaccineName: string
  lotNumber: string
  expiryDate: string
  manufacturer: string
  doseNumber: number
  seriesTotal: number
  route: AdministrationRoute
  site: AdministrationSite
  doseVolume: string
  administrationNotes: string
}

export type VaccinationOutcome = "administered" | "withheld" | "referred"

export type WithholdReason =
  | "contraindication_present"
  | "patient_declined"
  | "acute_illness_today"
  | "pregnancy_live_vaccine"
  | "out_of_stock"
  | "referred_to_physician"
  | "other"

export type AssessmentOutcome = "prescribed" | "referred" | "not_prescribed" | "abandoned"

export type NonPrescribeReason =
  | "patient_declined"
  | "otc_sufficient"
  | "clinical_judgment"
  | "already_treating"
  | "referred_to_physician"
  | "referred_elsewhere"
  | "other"

export type AbandonmentReason =
  | "patient_left"
  | "patient_deferred"
  | "lost_to_followup"
  | "duplicate"
  | "other"

export type UserRole = "owner" | "pharmacist" | "technician" | "relief"
export type PharmacyMemberRole = "owner" | "pharmacist" | "technician" | "relief"

export interface Profile {
  id: string
  pharmacyId: string | null
  activeRole: PharmacyMemberRole | null
  isPlatformAdmin: boolean
  fullName: string
  email: string
  province: string | null
  provincialLicense: string | null
  createdAt: string
}

export interface PharmacyMember {
  id: string
  userId: string
  pharmacyId: string
  role: PharmacyMemberRole
  isActive: boolean
  createdAt: string
  pharmacyName?: string
}

export interface Pharmacy {
  id: string
  name: string
  address: string
  city: string
  province: string
  postalCode: string
  phone: string
  fax: string
  subscriptionStatus: string
  subscriptionTier: string
  seats: number
  createdAt: string
}

export interface Invitation {
  id: string
  pharmacyId: string
  email: string
  role: UserRole | "platform_admin"
  token: string
  acceptedAt: string | null
  expiresAt: string
  createdAt: string
}

// --- Prescription adaptation and renewal ------------------------------------
// These carry allergies, medications and pregnancy/lactation status because
// an adaptation or renewal decision is about them. They belong to
// AdaptationData only — the minor-ailments PatientInfo stays free of them.

export type AdaptationServiceType = "renewal" | "adaptation"

export type AdaptationRxSource =
  | "in_hand"
  | "pharmacy_copy"
  | "verbal_confirmation"
  | "medical_record"

export type AdaptationChangeElement = "dose" | "dosageForm" | "regimen" | "route"

export interface AdaptationOriginalRx {
  drugName: string
  strength: string
  dosageForm: string
  dose: string
  frequency: string
  route: string
  prescriberName: string
  prescriberContact: string
  dateWritten: string
  dateReceived: string
  originalQuantity: number
  refills: number
  isControlledSubstance: boolean
  /** Null until the pharmacist selects which permitted kind of access applies. */
  source: AdaptationRxSource | null
}

export interface AdaptationPatient {
  name: string
  address: string
  city: string
  province: string
  postalCode: string
  conditions: string
  allergies: string
  currentMedications: string
  pregnancy: "yes" | "no" | "unknown" | "n/a"
  lactation: "yes" | "no" | "unknown" | "n/a"
  trigger: string
}

export interface AdaptationChange {
  element: AdaptationChangeElement
  from: string
  to: string
}

export interface AdaptationDecision {
  serviceType: AdaptationServiceType
  quantity: number | null
  daysSupply: number | null
  refills: number | null
  changes: AdaptationChange[]
  newDirections: string
  continuityRationale: string
  changeRationale: string
  guidelinesConsulted: string
  labsConsidered: string
  monitoringPlan: string
  consentConfirmed: boolean
}

export interface AdaptationNotification {
  prescriberName: string
  prescriberContact: string
  pcpName: string
  pcpContact: string
  method: "fax" | "hand" | "other"
  patientAdvised: boolean
}

export interface AdaptationData {
  /** The date the adapted/renewed prescription is issued — the date of the service. */
  dateIssued: string
  original: AdaptationOriginalRx
  patient: AdaptationPatient
  decision: AdaptationDecision
  notification: AdaptationNotification
  pharmacistName: string
  pharmacistLicense: string
  pharmacy: { name: string; address: string; phone: string; fax: string }
}

// --- MedsCheck Annual -------------------------------------------------------
// A medication review is about the medication list, so these carry
// medications, allergies and the health card number. They belong to
// MedsCheckData only — the minor-ailments PatientInfo stays free of them.

export type MedsCheckMedType = "rx" | "otc" | "nhp"
export type MedsCheckYesNo = "yes" | "no"

export interface MedsCheckMedication {
  id: string
  name: string
  strength: string
  dosageForm: string
  directions: string
  indication: string
  type: MedsCheckMedType | null
  adherenceIssue: MedsCheckYesNo | null
  patientComments: string
  pharmacistNotes: string
  recordComments: string
}

export interface MedsCheckDiscontinued {
  id: string
  name: string
  strength: string
  dosageForm: string
  previousDirections: string
  notes: string
}

/** A therapeutic issue row on the Worksheet. `issueType` is one of the ministry's texts. */
export interface MedsCheckIssue {
  id: string
  issueType: string
  conditionNotAddressed: string
  suggestedTherapy: string
  actionTaken: string
}

export interface MedsCheckProvider {
  lastName: string
  firstName: string
  designation: string
  phone: string
  faxNumber: string
  email: string
}

export interface MedsCheckAddress {
  unitNo: string
  streetNo: string
  streetName: string
  poBox: string
  city: string
  province: string
  postalCode: string
}

export interface MedsCheckPatient {
  lastName: string
  firstName: string
  gender: string
  dateOfBirth: string
  healthCardNumber: string
  phone: string
  email: string
  address: MedsCheckAddress
}

export interface MedsCheckCaregiver {
  lastName: string
  firstName: string
  phone: string
  email: string
  notes: string
}

/** One checkbox group on the Worksheet. For a single box, "yes" means ticked. */
export interface MedsCheckFlag {
  key: string
  answer: MedsCheckYesNo | null
  detail: string
}

export interface MedsCheckLifestyle {
  tobacco: MedsCheckFlag
  recreationalDrugs: MedsCheckFlag
  alcohol: MedsCheckFlag
  exercise: MedsCheckFlag
  other: MedsCheckFlag
  smokingCessation: boolean
  cigarettesPerDay: string
}

export interface MedsCheckFollowUpProvider {
  id: string
  lastName: string
  firstName: string
  specialty: string
}

export interface MedsCheckData {
  patient: MedsCheckPatient
  caregiver: MedsCheckCaregiver
  provider: MedsCheckProvider
  allergies: string
  noKnownAllergies: boolean
  /** The patient's or agent's drawn signature, as a PNG image. Held in memory only; never persisted or logged. */
  patientSignature: string | null
  /** Set when the patient cannot sign on screen and will sign the printed Acknowledgement with a pen. */
  signatureOnPaper: boolean
  acknowledgementDate: string
  medications: MedsCheckMedication[]
  /** Set once the pharmacist confirms the patient qualifies despite fewer than three prescriptions. */
  eligibilityConfirmed: boolean
  discontinued: MedsCheckDiscontinued[]
  noTherapeuticIssues: boolean
  issues: MedsCheckIssue[]
  lifestyle: MedsCheckLifestyle
  comorbidities: string
  clinicalNeed: string
  characteristics: MedsCheckFlag[]
  sources: MedsCheckFlag[]
  checklist: MedsCheckFlag[]
  followUpProviders: MedsCheckFollowUpProvider[]
  summary: string
  patientGoals: string
  whatIWillDo: string
  resources: string
  otherFollowUp: string
  reviewDate: string
  reviewTime: string
  pharmacistName: string
  pharmacistLicense: string
  pharmacy: { name: string; address: MedsCheckAddress; phone: string; fax: string }
}

export * from "./incidents"
