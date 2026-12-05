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

  it("describes adaptation.performed with service type, notification status, and fingerprint", () => {
    const fingerprint = "c".repeat(64)
    const renewal = describeAuditEvent(
      row("adaptation.performed", {
        service_type: "renewal",
        prescriber_notified: "yes",
        notification_fingerprint: fingerprint,
      }),
      "Jane Doe",
    )
    expect(renewal.title).toBe("Prescription adapted or renewed")
    expect(renewal.details).toEqual(["Service type: Renewal", "Prescriber notified"])
    expect(renewal.fingerprint).toBe(fingerprint)

    const adaptation = describeAuditEvent(
      row("adaptation.performed", {
        service_type: "adaptation",
        prescriber_notified: "no",
        notification_fingerprint: fingerprint,
      }),
      "Jane Doe",
    )
    expect(adaptation.details).toEqual(["Service type: Adaptation", "Prescriber notification not required"])
  })

  it("gives every event type the app writes a readable title", () => {
    for (const type of Object.keys(EVENT_TITLES)) expect(EVENT_TITLES[type].length).toBeGreaterThan(3)
    expect(describeAuditEvent(row("auth.login", { method: "password" }), "Jane Doe").title).toBe("Signed in")
    expect(describeAuditEvent(row("vaccination.administered"), "Jane Doe").title).toBe("Vaccination administered")
    expect(describeAuditEvent(row("adaptation.performed"), "Jane Doe").title).toBe("Prescription adapted or renewed")
    expect(describeAuditEvent(row("incident.created"), "Jane Doe").title).toBe("Incident or near miss recorded")
    expect(describeAuditEvent(row("cqi_meeting.recorded"), "Jane Doe").title).toBe("Quarterly CQI meeting recorded")
    expect(describeAuditEvent(row("ssa.recorded"), "Jane Doe").title).toBe("Safety Self-Assessment recorded")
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

  it("strips PHI keys and redacts OHIP patterns from metadata", () => {
    const known = describeAuditEvent(
      row("pharmacy.created", {
        pharmacy_name: "1234-567-890",
        patient_name: "John Smith",
        ohip: "1234-567-890 AB",
        dob: "1985-04-12",
      }),
      "Jane Doe",
    )
    expect(known.details).toEqual(["Pharmacy name: [REDACTED]"])

    const unknown = describeAuditEvent(
      row("future.event", {
        patient_name: "John Smith",
        ohip: "9999-888-777",
        dob: "1985-04-12",
        note: "1234-567-890",
      }),
      "Jane Doe",
    )
    expect(unknown.details).toEqual(["Note: [REDACTED]"])
  })

  it("masks staff emails in auth.email_change and team.invite_created", () => {
    const emailChange = describeAuditEvent(
      row("auth.email_change", {
        old_email: "old.user@example.com",
        new_email: "new.user@example.com",
      }),
      "Jane Doe",
    )
    expect(emailChange.details).toEqual([
      "Old email: o***@example.com",
      "New email: n***@example.com",
    ])

    const invite = describeAuditEvent(
      row("team.invite_created", {
        invite_email: "colleague@pharmacy.ca",
      }),
      "Jane Doe",
    )
    expect(invite.details).toEqual(["Invite email: c***@pharmacy.ca"])
  })
})

describe("formatWhen", () => {
  it("shows the date and time in Ontario", () => {
    expect(formatWhen("2026-11-29T15:04:05+00:00")).toContain("2026")
    expect(formatWhen("2026-11-29T15:04:05+00:00")).toContain("10:04")
  })
})
