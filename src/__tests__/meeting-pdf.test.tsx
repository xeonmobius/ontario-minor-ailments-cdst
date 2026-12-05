import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import type { CqiMeeting, IncidentRecord } from "@/types/incidents"

vi.mock("@react-pdf/renderer", () => ({
  Document: ({ children }: { children: ReactNode }) => <div data-testid="doc">{children}</div>,
  Page: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  View: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  StyleSheet: { create: <T,>(s: T): T => s },
}))

import { CqiMeetingPdf } from "@/components/incidents/meeting-pdf"

const mockMeeting: CqiMeeting = {
  id: "mt-1",
  pharmacyId: "pharm-1",
  meetingDate: "2026-12-04",
  quarter: "2026-Q4",
  attendees: [{ name: "Jane Doe", role: "owner" }],
  notes: "Reviewed Q4 near misses and updated bin labels.",
  actionItems: [{ description: "Add tall-man labels", ownerName: "Jane Doe", dueDate: "2026-12-20" }],
  agendaSections: {
    noteTaker: "Alex Tech",
    previousFollowUpNotes: "MSSA barrier: shelf space cleared.",
    successesAndSafetyTips: "Double-check caught 3 near misses.",
    sharedWithTeam: true,
  },
  reviewedIncidentIds: ["inc-1"],
  createdBy: "user-1",
  updatedBy: "user-1",
  createdAt: "2026-12-04T12:00:00Z",
  updatedAt: "2026-12-04T12:00:00Z",
}

const mockIncident: IncidentRecord = {
  id: "inc-1",
  anonymousExportId: "anon-1",
  pharmacyId: "pharm-1",
  eventKind: "near_miss",
  incidentDate: "2026-11-15",
  incidentTime: "11:00",
  patientDob: null,
  patientAgeRange: "18-64",
  patientGender: "female",
  incidentType: "wrong_strength",
  discoveredByRole: "pharmacist",
  prescriberRole: "physician",
  stagesInvolved: ["final_check"],
  medications: [{ drugName: "Amoxicillin", strength: "500 mg", din: "02230011" }],
  routeOfAdministration: "oral",
  associatedFactors: ["none_of_the_above"],
  degreeOfHarm: null,
  description: "Caught during final check.",
  contributingFactors: { categories: ["look_alike_sound_alike"], details: "" },
  actionsTaken: "Corrected before dispensing.",
  schemaVersion: 1,
  createdBy: "user-1",
  updatedBy: "user-1",
  createdAt: "2026-11-15T11:00:00Z",
  updatedAt: "2026-11-15T11:00:00Z",
  local: {
    status: "closed",
    localReferenceCode: "",
    internalNotes: "",
    staffDebriefNotes: "",
    isReliefEntry: false,
    reliefStaffName: "",
    reliefStaffRole: "",
    reliefStaffLicense: "",
  },
}

describe("CqiMeetingPdf", () => {
  afterEach(cleanup)

  it("renders quarter, pharmacy name, attendees, reviewed events, notes, and disclaimer", () => {
    render(
      <CqiMeetingPdf
        meeting={mockMeeting}
        pharmacyName="Maple Leaf Pharmacy"
        reviewedIncidents={[mockIncident]}
      />,
    )

    expect(screen.getByText(/quarterly cqi meeting summary — 2026-q4/i)).toBeInTheDocument()
    expect(screen.getByText(/note taker: alex tech/i)).toBeInTheDocument()
    expect(screen.getByText(/maple leaf pharmacy/i)).toBeInTheDocument()
    expect(screen.getByText(/jane doe \(owner\)/i)).toBeInTheDocument()
    expect(screen.getByText(/mssa barrier: shelf space cleared/i)).toBeInTheDocument()
    expect(screen.getByText(/double-check caught 3 near misses/i)).toBeInTheDocument()
    expect(screen.getByText(/2026-11-15 — near miss/i)).toBeInTheDocument()
    expect(screen.getByText(/reviewed q4 near misses/i)).toBeInTheDocument()
    expect(screen.getByText(/add tall-man labels/i)).toBeInTheDocument()
    expect(screen.getByText(/minutes shared with pharmacy team: yes/i)).toBeInTheDocument()
    expect(screen.getByText(/contains no direct patient identifiers/i)).toBeInTheDocument()
  })
})
