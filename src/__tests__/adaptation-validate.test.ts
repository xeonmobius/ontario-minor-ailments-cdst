import { describe, expect, it } from "vitest"
import { validateAdaptation, eligibilityNote } from "@/lib/adaptation/validate"
import { createEmptyAdaptation, fullAdaptationChange, fullAdaptationData } from "@/lib/adaptation/fixtures"
import type { AdaptationData } from "@/types"

const fields = (data: AdaptationData) => validateAdaptation(data).map((i) => i.field)

describe("validateAdaptation", () => {
  it("passes a complete renewal and a complete adaptation", () => {
    expect(validateAdaptation(fullAdaptationData())).toEqual([])
    expect(validateAdaptation(fullAdaptationChange())).toEqual([])
  })

  it("names every missing field at once on an empty renewal", () => {
    const data = createEmptyAdaptation({ pharmacistName: "", pharmacistLicense: "", pharmacy: null, today: "2026-11-29" })
    data.decision.serviceType = "renewal"
    expect(fields(data)).toContain("original.drugName")
    expect(fields(data)).toContain("original.prescriberName")
    expect(fields(data)).toContain("original.prescriberContact")
    expect(fields(data)).toContain("original.dateWritten")
    expect(fields(data)).toContain("original.source")
    expect(fields(data)).toContain("patient.name")
    expect(fields(data)).toContain("patient.address")
    expect(fields(data)).toContain("decision.quantity")
    expect(fields(data)).toContain("decision.daysSupply")
    expect(fields(data)).toContain("decision.continuityRationale")
    expect(fields(data)).toContain("decision.consentConfirmed")
    expect(fields(data)).toContain("notification.prescriberName")
    expect(fields(data)).toContain("notification.prescriberContact")
    expect(fields(data)).toContain("notification.patientAdvised")
    expect(fields(data)).toContain("pharmacistLicense")
  })

  it("names each missing field with a message a pharmacist can act on", () => {
    const data = fullAdaptationData()
    data.patient.name = ""
    expect(validateAdaptation(data)[0]).toMatchObject({ field: "patient.name", message: /patient/i })
  })

  it("blocks an adaptation that changes nothing", () => {
    const data = fullAdaptationChange()
    data.decision.changes = []
    expect(fields(data)).toContain("decision.changes")
  })

  it("blocks a controlled-substance route change with its own message", () => {
    const data = fullAdaptationChange()
    data.original.isControlledSubstance = true
    data.decision.changes = [{ element: "route", from: "oral", to: "sublingual" }]
    const issues = validateAdaptation(data)
    expect(issues.map((i) => i.field)).toContain("decision.changes")
    expect(issues.find((i) => i.field === "decision.changes")!.message).toMatch(/route/i)
  })

  it("blocks a controlled-substance renewal outside the 2-year window", () => {
    const data = fullAdaptationData()
    data.original.isControlledSubstance = true
    data.original.dateReceived = "2024-01-01"
    expect(fields(data)).toContain("original.dateReceived")
  })

  it("checks the 2-year window against today, not the fixture date", () => {
    const data = fullAdaptationData()
    data.original.isControlledSubstance = true
    data.original.dateReceived = new Date(Date.now() - 3 * 365.25 * 86400e3).toISOString().slice(0, 10)
    expect(fields(data)).toContain("original.dateReceived")
  })

  it("blocks a renewal above the 12-month limit via the days supply", () => {
    const data = fullAdaptationData()
    data.decision.daysSupply = 400
    expect(fields(data)).toContain("decision.daysSupply")
  })

  it("requires an adaptation's new directions and monitoring plan", () => {
    const data = fullAdaptationChange()
    data.decision.newDirections = "  "
    data.decision.monitoringPlan = ""
    expect(fields(data)).toContain("decision.newDirections")
    expect(fields(data)).toContain("decision.monitoringPlan")
  })
})

describe("eligibilityNote", () => {
  it("is shown before the pharmacist starts, and silent once the review is under way", () => {
    const empty = createEmptyAdaptation({ pharmacistName: "", pharmacistLicense: "", pharmacy: null, today: "2026-11-29" })
    expect(eligibilityNote(empty)).toMatch(/knowledge and skill/i)
    expect(eligibilityNote(fullAdaptationData())).toBeNull()
  })
})
