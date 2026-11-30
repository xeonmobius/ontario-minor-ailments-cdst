import type { AdaptationData, PharmacyDefaults } from "@/types"

/**
 * Fake data for tests and the owner's eye-check. Nothing here is a real
 * person. Never imported by the wizards.
 */

export function createEmptyAdaptation(input: {
  pharmacistName: string
  pharmacistLicense: string
  pharmacy: PharmacyDefaults | null
  today: string
}): AdaptationData {
  const { pharmacy } = input
  return {
    dateIssued: input.today,
    original: {
      drugName: "",
      strength: "",
      dosageForm: "",
      dose: "",
      frequency: "",
      route: "",
      prescriberName: "",
      prescriberContact: "",
      dateWritten: "",
      dateReceived: input.today,
      originalQuantity: 0,
      refills: 0,
      isControlledSubstance: false,
      source: null,
    },
    patient: {
      name: "",
      address: "",
      city: "",
      province: "",
      postalCode: "",
      conditions: "",
      allergies: "",
      currentMedications: "",
      pregnancy: "n/a",
      lactation: "n/a",
      trigger: "",
    },
    decision: {
      serviceType: "renewal",
      quantity: null,
      daysSupply: null,
      refills: null,
      changes: [
        { element: "dose", from: "", to: "" },
        { element: "dosageForm", from: "", to: "" },
        { element: "regimen", from: "", to: "" },
        { element: "route", from: "", to: "" },
      ],
      newDirections: "",
      continuityRationale: "",
      changeRationale: "",
      guidelinesConsulted: "",
      labsConsidered: "",
      monitoringPlan: "",
      consentConfirmed: false,
    },
    notification: {
      prescriberName: "",
      prescriberContact: "",
      pcpName: "",
      pcpContact: "",
      method: "fax",
      patientAdvised: false,
    },
    pharmacistName: input.pharmacistName,
    pharmacistLicense: input.pharmacistLicense,
    pharmacy: {
      name: pharmacy?.pharmacyName ?? "",
      address: [pharmacy?.address, pharmacy?.city, pharmacy?.province, pharmacy?.postalCode].filter(Boolean).join(", "),
      phone: pharmacy?.phone ?? "",
      fax: pharmacy?.fax ?? "",
    },
  }
}

export function fullAdaptationData(): AdaptationData {
  const data = createEmptyAdaptation({
    pharmacistName: "Jane Sample",
    pharmacistLicense: "12345",
    pharmacy: {
      pharmacyName: "Sample Pharmacy",
      address: "1 Test St",
      city: "Town",
      province: "ON",
      postalCode: "A1A1A1",
      phone: "555-555-0001",
      fax: "555-555-0002",
      pharmacistName: "Jane Sample",
      provincialLicense: "12345",
      registrationNumber: "",
    },
    today: "2026-11-29",
  })
  data.original = {
    drugName: "ATORVASTATIN",
    strength: "20 MG",
    dosageForm: "Tablet",
    dose: "10 mg",
    frequency: "Once daily",
    route: "Oral",
    prescriberName: "Dr. Jane Doe",
    prescriberContact: "555-555-5556",
    dateWritten: "2025-06-01",
    dateReceived: "2025-06-03",
    originalQuantity: 90,
    refills: 3,
    isControlledSubstance: false,
    source: "in_hand",
  }
  data.patient = {
    name: "SAMPLE FAKE",
    address: "2 Test St",
    city: "Town",
    province: "ON",
    postalCode: "A1A1A1",
    conditions: "Hypertension",
    allergies: "Penicillin (rash)",
    currentMedications: "Lisinopril 10 mg daily",
    pregnancy: "n/a",
    lactation: "n/a",
    trigger: "Prescriber on leave; therapy is stable",
  }
  data.decision = {
    ...data.decision,
    quantity: 90,
    daysSupply: 90,
    refills: 0,
    continuityRationale: "Stable chronic therapy, no changes in 12 months; prescriber unreachable for 2 weeks.",
    monitoringPlan: "Patient to return in 90 days or sooner if side effects occur.",
    consentConfirmed: true,
  }
  data.notification = {
    prescriberName: "Dr. Jane Doe",
    prescriberContact: "555-555-5556",
    pcpName: "Dr. Jane Doe",
    pcpContact: "555-555-5556",
    method: "fax",
    patientAdvised: true,
  }
  return data
}

export function fullAdaptationChange(): AdaptationData {
  const data = fullAdaptationData()
  data.decision.serviceType = "adaptation"
  data.decision.quantity = null
  data.decision.daysSupply = null
  data.decision.changes = [{ element: "regimen", from: "Once daily", to: "Once daily at bedtime" }]
  data.decision.newDirections = "Take one tablet at bedtime with food."
  data.decision.changeRationale = "Patient reports morning dizziness; nighttime dosing reduces orthostatic symptoms."
  data.decision.guidelinesConsulted = "Ontario formulary monograph; product monograph."
  data.decision.labsConsidered = "None available at the time of the review."
  return data
}
