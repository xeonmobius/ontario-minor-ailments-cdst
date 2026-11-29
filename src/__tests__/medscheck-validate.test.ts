import { describe, expect, it } from "vitest"
import { eligibilityWarning, validateMedsCheck } from "@/lib/medscheck/validate"
import { fullMedsCheckData } from "@/lib/medscheck/fixtures"
import type { MedsCheckData } from "@/types"

const fields = (data: MedsCheckData) => validateMedsCheck(data).map((i) => i.field)

describe("validateMedsCheck", () => {
  it("passes a complete review", () => {
    expect(validateMedsCheck(fullMedsCheckData())).toEqual([])
  })

  it.each([
    ["patient.lastName", (d: MedsCheckData) => (d.patient.lastName = "")],
    ["patient.firstName", (d: MedsCheckData) => (d.patient.firstName = " ")],
    ["patient.dateOfBirth", (d: MedsCheckData) => (d.patient.dateOfBirth = "")],
    ["patient.phone", (d: MedsCheckData) => (d.patient.phone = "")],
    ["patient.healthCardNumber", (d: MedsCheckData) => (d.patient.healthCardNumber = "")],
    ["provider.lastName", (d: MedsCheckData) => (d.provider.lastName = "")],
    ["provider.faxNumber", (d: MedsCheckData) => (d.provider.faxNumber = "")],
    ["pharmacistName", (d: MedsCheckData) => (d.pharmacistName = "")],
    ["pharmacistLicense", (d: MedsCheckData) => (d.pharmacistLicense = "")],
    ["acknowledgementConfirmed", (d: MedsCheckData) => (d.acknowledgementConfirmed = false)],
  ])("names %s when it is missing", (field, remove) => {
    const data = fullMedsCheckData()
    remove(data)
    expect(fields(data)).toEqual([field])
  })

  it("blocks when there are no medications, or when a medication has no name", () => {
    const none = fullMedsCheckData()
    none.medications = []
    expect(fields(none)).toEqual(["medications"])
    const unnamed = fullMedsCheckData()
    unnamed.medications[1].name = "  "
    expect(fields(unnamed)).toEqual(["medications.1.name"])
  })

  it("requires allergy text or an explicit no-known-allergies confirmation", () => {
    const data = fullMedsCheckData()
    data.allergies = ""
    expect(fields(data)).toContain("allergies")
    data.noKnownAllergies = true
    expect(fields(data)).not.toContain("allergies")
  })

  it("gives each issue a message a pharmacist can act on", () => {
    const data = fullMedsCheckData()
    data.patient.lastName = ""
    expect(validateMedsCheck(data)[0].message).toMatch(/last name/i)
  })
})

describe("eligibilityWarning", () => {
  it("is silent for three or more prescription medications", () => {
    const data = fullMedsCheckData()
    data.medications = data.medications.map((m) => ({ ...m, type: "rx" as const }))
    data.medications = data.medications.slice(0, 3)
    expect(eligibilityWarning(data)).toBeNull()
  })

  it("warns with the program wording for two, counting only rows typed as prescriptions", () => {
    const data = fullMedsCheckData()
    data.medications = data.medications.map((m) => ({ ...m, type: "rx" as const })).slice(0, 3)
    data.medications[2].type = "otc" as const
    expect(eligibilityWarning(data)).toBe(
      "MedsCheck Annual requires three or more prescription medications for a chronic condition.",
    )
  })
})
