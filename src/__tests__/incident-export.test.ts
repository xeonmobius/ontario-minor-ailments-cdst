import { describe, expect, it } from "vitest"
import {
  serializeOffboardingCsv,
  serializeOffboardingJson,
  toNidrAnonymousRecord,
} from "@/lib/incidents/export"
import type { IncidentRecord } from "@/types/incidents"

const sampleIncident: IncidentRecord = {
  id: "inc-internal-1",
  anonymousExportId: "anon-uuid-1",
  pharmacyId: "pharm-secret-1",
  eventKind: "incident",
  incidentDate: "2026-12-01",
  incidentTime: "10:15",
  patientDob: "1985-04-12",
  patientAgeRange: null,
  patientGender: "female",
  incidentType: "wrong_drug",
  discoveredByRole: "pharmacist",
  prescriberRole: "physician",
  stagesInvolved: ["filling"],
  medications: [{ drugName: "Amoxicillin", strength: "500 mg", din: "02230011" }],
  routeOfAdministration: "oral",
  associatedFactors: ["none_of_the_above"],
  degreeOfHarm: "no_harm",
  description: "Dispensed wrong strength.",
  contributingFactors: { categories: ["look_alike_sound_alike"], details: "Similar boxes" },
  actionsTaken: "Replaced medication.",
  schemaVersion: 1,
  createdBy: "user-secret-1",
  updatedBy: "user-secret-2",
  createdAt: "2026-12-01T10:20:00Z",
  updatedAt: "2026-12-01T10:20:00Z",
  local: {
    status: "open",
    localReferenceCode: "LOC-99",
    internalNotes: "Private internal note",
    staffDebriefNotes: "Private debrief",
    isReliefEntry: true,
    reliefStaffName: "Alex Relief",
    reliefStaffRole: "Pharmacist",
    reliefStaffLicense: "OCP-111",
  },
}

describe("toNidrAnonymousRecord", () => {
  it("strips pharmacyId, user IDs, DOB, and all local-only fields", () => {
    const anon = toNidrAnonymousRecord(sampleIncident)
    const serialized = JSON.stringify(anon)

    expect(anon.anonymousExportId).toBe("anon-uuid-1")
    expect(anon.patientAgeRange).toBe("18-64")
    expect(serialized).not.toContain("inc-internal-1")
    expect(serialized).not.toContain("pharm-secret-1")
    expect(serialized).not.toContain("user-secret-1")
    expect(serialized).not.toContain("1985-04-12")
    expect(serialized).not.toContain("Private internal note")
    expect(serialized).not.toContain("Alex Relief")
  })
})

describe("offboarding export serializers", () => {
  it("serializes JSON and CSV with formula-injection neutralization", () => {
    const bundle = {
      exportedAt: "2026-12-04T12:00:00Z",
      pharmacyId: "pharm-1",
      incidents: [{ ...sampleIncident, description: "=SUM(A1:A2)" }],
      cqiActionPlans: [],
      cqiMeetings: [],
      safetySelfAssessments: [],
    }

    const json = serializeOffboardingJson(bundle)
    expect(JSON.parse(json).incidents).toHaveLength(1)

    const csv = serializeOffboardingCsv(bundle)
    expect(csv).toContain("'=SUM(A1:A2)")
  })
})
