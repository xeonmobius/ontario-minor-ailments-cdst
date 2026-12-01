import type { MedsCheckData, MedsCheckFlag } from "@/types"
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
  data.provider = { lastName: "Doe", firstName: "Jane", designation: "MD", phone: "555-555-0004", faxNumber: "555-555-5556", email: "" }
  data.allergies = "PENICILLIN - RASH"
  // A real 120x40 PNG of a pen stroke, standing in for a drawn signature.
  data.patientSignature = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAAoCAYAAAA16j4lAAABuUlEQVR4nO2ay3HEMAxDHdbAQ4pJ+SkmB/WQTA6e2XGsPyDJCt5pL0vYBEnTGh+HEEIIIYQQQgjxf3hDBvP3j+/zd/j6hMYWbdhBMBcNM/buwAxmmPIb44wjkycavFvyfaOignfw67O3J0F3/x2RcL+Y+3ST7WmL1YxnvQ8ymVFUlGdwr9G5opnRVU7WZE0OY3cv4kJnTIYwsLCYk4O2RaOL5ppwZLI9Yu4Ik3PxevWM1b2oZSsWExXXMzGYJt/FQest1cEtCxt6Uw+ZYkXo5rSResY0YkQXs81l7AEl2iiTbZXXopq4jFEdCu4FoVtTWAiTlxrRNfQk2ws2ZrTu67FrjXavycbuXsaYjlES3zvMbdWNGduSw1LNpTq4dezXmuPEPaDmXbalqFpNthHPXmYXl45MByU69d+rxgzN5ToYsbTlTHZwolMxUkeNbM1mgxkmsEnddABeS2nCmZqp2FM6+K7KexNQehYeCIXWsgmjNHOxbafvrHKjOhCvv+Zdlq05rYNjyxZ7ZI7i2lUrNITt0r05wqDrX8ncaZynOiO+zvCHf3LTy/TXJBbqJCGEEEIIIYQQx19+ALndlnrjpP+iAAAAAElFTkSuQmCC"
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

/**
 * Every field filled and every box ticked, with no blank part anywhere.
 * Used to prove that each builder can reach every field it maps.
 */
export function everythingFilledMedsCheckData(): MedsCheckData {
  const data = fullMedsCheckData()
  const tick = (f: { key: string }): MedsCheckFlag => ({ key: f.key, answer: "yes", detail: `Detail for ${f.key}` })
  data.patient.address = { unitNo: "1", streetNo: "2", streetName: "Test St", poBox: "Box 3", city: "Town", province: "ON", postalCode: "A1A1A1" }
  data.pharmacy.address = { ...data.pharmacy.address, unitNo: "1", streetNo: "1", poBox: "Box 2" }
  data.caregiver.email = "agent@example.test"
  data.provider.email = "jane.doe@example.test"
  data.lifestyle = {
    tobacco: tick({ key: "tobacco" }),
    recreationalDrugs: tick({ key: "recreationalDrugs" }),
    alcohol: tick({ key: "alcohol" }),
    exercise: tick({ key: "exercise" }),
    other: tick({ key: "other" }),
    smokingCessation: true,
    cigarettesPerDay: "10",
  }
  data.characteristics = data.characteristics.map(tick)
  data.sources = data.sources.map(tick)
  data.checklist = data.checklist.map(tick)
  data.medications = data.medications.map((m) => ({ ...m, patientComments: `Comment ${m.name}`, recordComments: `Record ${m.name}` }))
  return data
}

export function parseDataXml(xml: string): XMLDocument {
  const doc = new DOMParser().parseFromString(xml, "application/xml")
  const error = doc.querySelector("parsererror")
  if (error) throw new Error(`Data section is not well-formed XML: ${error.textContent}`)
  return doc
}
