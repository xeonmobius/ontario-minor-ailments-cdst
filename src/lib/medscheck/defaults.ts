import type {
  MedsCheckData,
  MedsCheckFlag,
  MedsCheckMedication,
  PharmacyDefaults,
} from "@/types"
import { MEDSCHECK_CHARACTERISTICS, MEDSCHECK_SOURCES, MEDSCHECK_CHECKLIST } from "./field-maps"

const emptyAddress = () => ({
  unitNo: "",
  streetNo: "",
  streetName: "",
  poBox: "",
  city: "",
  province: "",
  postalCode: "",
})

const emptyFlag = (key: string): MedsCheckFlag => ({ key, answer: null, detail: "" })

/**
 * A fresh review. Only pharmacy, pharmacist and date are prefilled — never
 * anything clinical. Every checkbox starts unticked and every box empty.
 */
export function createEmptyMedsCheck(input: {
  pharmacistName: string
  pharmacistLicense: string
  pharmacy: PharmacyDefaults | null
  today: string
}): MedsCheckData {
  const { pharmacy } = input
  return {
    patient: {
      lastName: "",
      firstName: "",
      gender: "",
      dateOfBirth: "",
      healthCardNumber: "",
      phone: "",
      email: "",
      address: emptyAddress(),
    },
    caregiver: { lastName: "", firstName: "", phone: "", email: "", notes: "" },
    provider: { lastName: "", firstName: "", designation: "", phone: "", faxNumber: "", email: "" },
    allergies: "",
    noKnownAllergies: false,
    patientSignature: null,
    /** On-screen capture is disabled: the printed Acknowledgement is pen-signed. */
    signatureOnPaper: true,
    acknowledgementDate: input.today,
    medications: [],
    eligibilityConfirmed: false,
    discontinued: [],
    noTherapeuticIssues: false,
    issues: [],
    lifestyle: {
      tobacco: emptyFlag("tobacco"),
      recreationalDrugs: emptyFlag("recreationalDrugs"),
      alcohol: emptyFlag("alcohol"),
      exercise: emptyFlag("exercise"),
      other: emptyFlag("other"),
      smokingCessation: false,
      cigarettesPerDay: "",
    },
    comorbidities: "",
    clinicalNeed: "",
    characteristics: MEDSCHECK_CHARACTERISTICS.map((o) => emptyFlag(o.key)),
    sources: MEDSCHECK_SOURCES.map((o) => emptyFlag(o.key)),
    checklist: MEDSCHECK_CHECKLIST.map((o) => emptyFlag(o.key)),
    followUpProviders: [],
    summary: "",
    patientGoals: "",
    whatIWillDo: "",
    resources: "",
    otherFollowUp: "",
    reviewDate: input.today,
    reviewTime: "",
    pharmacistName: input.pharmacistName,
    pharmacistLicense: input.pharmacistLicense,
    pharmacy: {
      name: pharmacy?.pharmacyName ?? "",
      address: pharmacy
        ? {
            ...emptyAddress(),
            streetName: pharmacy.address,
            city: pharmacy.city,
            province: pharmacy.province,
            postalCode: pharmacy.postalCode,
          }
        : emptyAddress(),
      phone: pharmacy?.phone ?? "",
      fax: pharmacy?.fax ?? "",
    },
  }
}

export function newMedication(): MedsCheckMedication {
  return {
    id: crypto.randomUUID(),
    name: "",
    strength: "",
    dosageForm: "",
    directions: "",
    indication: "",
    type: null,
    adherenceIssue: null,
    patientComments: "",
    pharmacistNotes: "",
    recordComments: "",
  }
}
