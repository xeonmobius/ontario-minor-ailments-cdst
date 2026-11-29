import { describe, expect, it } from "vitest"
import { describeAuditEvent, EVENT_TITLES, formatWhen } from "@/lib/audit-view"

const row = (event_type: string, metadata: Record<string, unknown> = {}) => ({
  id: "e-1",
  event_type,
  actor_id: "u-1",
  created_at: "2026-11-29T15:04:05+00:00",
  metadata,
})

describe("describeAuditEvent", () => {
  it("describes a MedsCheck signing in plain words, with the fingerprint kept whole", () => {
    const fingerprint = "a".repeat(64)
    const described = describeAuditEvent(
      row("medscheck.forms_generated", {
        patient_signature: "on_screen",
        pharmacist_signature: "on_paper",
        acknowledgement_fingerprint: fingerprint,
      }),
      "Jane Doe",
    )
    expect(described.who).toBe("Jane Doe")
    expect(described.title).toBe("MedsCheck forms generated")
    expect(described.details).toEqual(["Patient signed on screen", "Pharmacist signed on paper"])
    expect(described.fingerprint).toBe(fingerprint)
  })

  it("says when the patient will sign on paper", () => {
    const described = describeAuditEvent(
      row("medscheck.forms_generated", { patient_signature: "on_paper", pharmacist_signature: "on_paper" }),
      null,
    )
    expect(described.details[0]).toBe("Patient will sign the printed form with a pen")
    expect(described.who).toBe("Team member")
  })

  it("gives every event type the app writes a readable title", () => {
    for (const type of Object.keys(EVENT_TITLES)) expect(EVENT_TITLES[type].length).toBeGreaterThan(3)
    expect(describeAuditEvent(row("auth.login", { method: "password" }), "Jane Doe").title).toBe("Signed in")
    expect(describeAuditEvent(row("vaccination.administered"), "Jane Doe").title).toBe("Vaccination administered")
  })

  it("shows an event type it does not know as its raw name rather than hiding it", () => {
    expect(describeAuditEvent(row("something.new"), "Jane Doe").title).toBe("something.new")
  })

  it("lists the other details with readable keys, skipping empty ones", () => {
    const described = describeAuditEvent(row("pharmacy.created", { pharmacy_name: "Rexall", pharmacy_id: "p-9", empty: null }), "Jane Doe")
    expect(described.details).toEqual(["Pharmacy name: Rexall", "Pharmacy id: p-9"])
  })

  it("renders nothing as [object Object] if a value is ever nested", () => {
    const described = describeAuditEvent(row("export.requested", { format: { a: 1 } }), "Jane Doe")
    expect(described.details.join(" ")).not.toContain("[object Object]")
  })
})

describe("formatWhen", () => {
  it("shows the date and time in Ontario", () => {
    expect(formatWhen("2026-11-29T15:04:05+00:00")).toContain("2026")
    expect(formatWhen("2026-11-29T15:04:05+00:00")).toContain("10:04")
  })
})
