import type { MedsCheckData } from "@/types"
import { createEmptyMedsCheck, newMedication } from "./defaults"

/**
 * Fake data for tests and for the Adobe Reader check. Nothing here is a
 * real person. Never imported by the wizard.
 */
export function fullMedsCheckData(): MedsCheckData {
  const data = createEmptyMedsCheck({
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
    today: "2026-11-28",
  })
  data.patient = {
    lastName: "SAMPLE",
    firstName: "FAKE",
    gender: "F",
    dateOfBirth: "1950-01-01",
    healthCardNumber: "0000-000-000",
    phone: "555-555-5555",
    email: "fake@example.test",
    address: { unitNo: "", streetNo: "2", streetName: "Test St", poBox: "", city: "Town", province: "ON", postalCode: "A1A1A1" },
  }
  data.caregiver = { lastName: "AGENT", firstName: "FAKE", phone: "555-555-0003", email: "", notes: "Test note" }
  data.provider = { lastName: "Doe", firstName: "Jane", designation: "MD", phone: "555-555-0004", fax: "555-555-5556", email: "" }
  data.allergies = "PENICILLIN - RASH"
  data.acknowledgementConfirmed = true
  data.eligibilityConfirmed = true
  data.medications = [
    { ...newMedication(), name: "ATORVASTATIN", strength: "20MG", dosageForm: "TABLET", directions: "1 tablet nightly", indication: "Cholesterol", type: "rx", adherenceIssue: "no", recordComments: "Take at bedtime" },
    { ...newMedication(), name: "METFORMIN", strength: "500MG", dosageForm: "TABLET", directions: "1 tablet twice daily", indication: "Diabetes", type: "rx", adherenceIssue: "no" },
    { ...newMedication(), name: "LISINOPRIL", strength: "10MG", dosageForm: "TABLET", directions: "1 tablet each morning", indication: "Blood pressure", type: "rx", adherenceIssue: "yes", pharmacistNotes: "Misses evening dose" },
    { ...newMedication(), name: "AMLODIPINE", strength: "5MG", dosageForm: "TABLET", directions: "1 tablet each morning", indication: "Blood pressure", type: "rx", adherenceIssue: "no" },
    { ...newMedication(), name: "VITAMIN D", strength: "1000IU", dosageForm: "TABLET", directions: "1 tablet daily", indication: "Bone health", type: "nhp", adherenceIssue: "no" },
  ]
  data.discontinued = [{ id: "d1", name: "HYDROCHLOROTHIAZIDE", strength: "25MG", dosageForm: "TABLET", previousDirections: "1 tablet daily", notes: "Stopped by prescriber" }]
  data.issues = [
    { id: "i1", issueType: "Dosage too low", conditionNotAddressed: "Blood pressure above target", suggestedTherapy: "Increase lisinopril", actionTaken: "Called Dr. Doe" },
    { id: "i2", issueType: "Non-compliance; patient is refusing to take the drug, or not taking it properly", conditionNotAddressed: "Misses evening dose", suggestedTherapy: "Simplify regimen", actionTaken: "Discussed with patient" },
  ]
  data.lifestyle = {
    tobacco: { key: "tobacco", answer: "yes", detail: "10" },
    recreationalDrugs: { key: "recreationalDrugs", answer: "no", detail: "" },
    alcohol: { key: "alcohol", answer: "yes", detail: "2 drinks per week" },
    exercise: { key: "exercise", answer: "yes", detail: "Walks daily" },
    other: { key: "other", answer: null, detail: "" },
    smokingCessation: true,
    cigarettesPerDay: "",
  }
  data.comorbidities = "Hypertension, type 2 diabetes"
  data.clinicalNeed = "Annual review"
  data.characteristics = data.characteristics.map((f) => (f.key === "chronic" ? { ...f, answer: "yes", detail: "Test detail" } : f))
  data.sources = data.sources.map((f) => (f.key === "pharmacyProfil" || f.key === "patient" ? { ...f, answer: "yes" } : f))
  data.checklist = data.checklist.map((f) => (f.key === "rXMeds" ? { ...f, answer: "yes", detail: "Test detail" } : f))
  data.followUpProviders = [{ id: "f1", lastName: "Doe", firstName: "Jane", specialty: "Family medicine" }]
  data.summary = "Reviewed all medications"
  data.patientGoals = "Better blood pressure"
  data.whatIWillDo = "Take medications daily"
  data.resources = "None"
  data.otherFollowUp = "Follow up by phone in 2 weeks"
  data.reviewTime = "10:30"
  return data
}

export function parseDataXml(xml: string): XMLDocument {
  const doc = new DOMParser().parseFromString(xml, "application/xml")
  const error = doc.querySelector("parsererror")
  if (error) throw new Error(`Data section is not well-formed XML: ${error.textContent}`)
  return doc
}
