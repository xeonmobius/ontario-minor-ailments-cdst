import { describe, expect, it } from "vitest"
import { dobToAgeRange, validateIncident } from "@/lib/incidents/validate"
import { detectPotentialPhi } from "@/lib/incidents/phi-warning"
import type { IncidentCoreInput } from "@/types/incidents"

function baseIncident(overrides: Partial<IncidentCoreInput> = {}): IncidentCoreInput {
  return {
    eventKind: "incident",
    incidentDate: "2026-12-01",
    incidentTime: "14:30",
    patientDob: null,
    patientAgeRange: "18-64",
    patientGender: "female",
    incidentType: "wrong_strength",
    discoveredByRole: "pharmacist",
    prescriberRole: "physician",
    stagesInvolved: ["order_entry", "final_check"],
    medications: [{ drugName: "Amoxicillin", strength: "500 mg", din: "02230011" }],
    routeOfAdministration: "oral",
    associatedFactors: ["none_of_the_above"],
    degreeOfHarm: "no_harm",
    description: "500 mg dispensed instead of 250 mg; patient contacted and replaced.",
    contributingFactors: {
      categories: ["workload_distractions"],
      details: "High afternoon volume during order entry.",
    },
    actionsTaken: "Replaced medication, counselled patient, reviewed double-check workflow.",
    ...overrides,
  }
}

describe("validateIncident", () => {
  it("passes a complete 15-field medication incident", () => {
    expect(validateIncident(baseIncident(), "2026-12-04")).toEqual([])
  })

  it("passes a complete near miss with degreeOfHarm = null", () => {
    const nearMiss = baseIncident({ eventKind: "near_miss", degreeOfHarm: null })
    expect(validateIncident(nearMiss, "2026-12-04")).toEqual([])
  })

  it("requires degreeOfHarm for incidents and rejects non-null degreeOfHarm for near misses", () => {
    const missingHarm = validateIncident(baseIncident({ degreeOfHarm: null }), "2026-12-04")
    expect(missingHarm.map((i) => i.field)).toContain("degreeOfHarm")

    const nearMissWithHarm = validateIncident(
      baseIncident({ eventKind: "near_miss", degreeOfHarm: "no_harm" }),
      "2026-12-04",
    )
    expect(nearMissWithHarm.map((i) => i.field)).toContain("degreeOfHarm")
  })

  it("requires either patientDob or patientAgeRange", () => {
    const missingBoth = validateIncident(
      baseIncident({ patientDob: null, patientAgeRange: null }),
      "2026-12-04",
    )
    expect(missingBoth.map((i) => i.field)).toContain("patientAgeRange")

    const withDobOnly = validateIncident(
      baseIncident({ patientDob: "1985-04-12", patientAgeRange: null }),
      "2026-12-04",
    )
    expect(withDobOnly).toEqual([])
  })

  it("rejects none_of_the_above combined with another associated factor", () => {
    const issues = validateIncident(
      baseIncident({ associatedFactors: ["none_of_the_above", "central_fill"] }),
      "2026-12-04",
    )
    expect(issues.map((i) => i.field)).toContain("associatedFactors")
  })

  it("rejects future incident dates and invalid DINs", () => {
    const issues = validateIncident(
      baseIncident({
        incidentDate: "2026-12-10",
        medications: [{ drugName: "Amoxicillin", strength: "500 mg", din: "1234" }],
      }),
      "2026-12-04",
    )
    expect(issues.map((i) => i.field)).toContain("incidentDate")
    expect(issues.map((i) => i.field)).toContain("medications.0.din")
  })
})

describe("dobToAgeRange", () => {
  it("maps DOBs into anonymous age buckets", () => {
    expect(dobToAgeRange("2026-06-01", "2026-12-04")).toBe("<1")
    expect(dobToAgeRange("2018-01-01", "2026-12-04")).toBe("1-12")
    expect(dobToAgeRange("2010-01-01", "2026-12-04")).toBe("13-17")
    expect(dobToAgeRange("1985-04-12", "2026-12-04")).toBe("18-64")
    expect(dobToAgeRange("1955-01-01", "2026-12-04")).toBe("65-79")
    expect(dobToAgeRange("1940-01-01", "2026-12-04")).toBe("80+")
  })
})

describe("detectPotentialPhi", () => {
  it("flags OHIP numbers, phone numbers, and emails without blocking", () => {
    expect(detectPotentialPhi("Patient OHIP 1234-567-890 AB")).toHaveLength(1)
    expect(detectPotentialPhi("Called 416-555-0199 and emailed user@example.com")).toHaveLength(2)
    expect(detectPotentialPhi("Wrong strength dispensed during busy shift")).toEqual([])
  })
})
