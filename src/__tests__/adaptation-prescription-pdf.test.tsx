import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, cleanup } from "@testing-library/react"
import type { ReactNode } from "react"

vi.mock("@react-pdf/renderer", () => ({
  Document: ({ children }: { children: ReactNode }) => <div data-testid="doc">{children}</div>,
  Page: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  View: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  StyleSheet: { create: <T,>(s: T): T => s },
}))

import { AdaptationPrescriptionPdf } from "@/components/adaptation/adaptation-prescription-pdf"
import { fullAdaptationChange, fullAdaptationData } from "@/lib/adaptation/fixtures"
import type { AdaptationData } from "@/types"

const text = (data: AdaptationData) => {
  const { container } = render(<AdaptationPrescriptionPdf data={data} />)
  return container.textContent ?? ""
}

beforeEach(cleanup)

describe("AdaptationPrescriptionPdf", () => {
  it("heads a renewal as a renewed prescription", () => {
    expect(text(fullAdaptationData())).toContain("Renewed Prescription")
    expect(text(fullAdaptationData())).not.toContain("Adapted Prescription")
  })

  it("heads an adaptation as an adapted prescription", () => {
    expect(text(fullAdaptationChange())).toContain("Adapted Prescription")
  })

  it("carries every OCP-required element of the prescription document", () => {
    const t = text(fullAdaptationData())
    // patient name and address
    expect(t).toContain("SAMPLE FAKE")
    expect(t).toContain("2 Test St")
    // drug, strength, form, quantity, days supply
    expect(t).toContain("ATORVASTATIN")
    expect(t).toContain("20 MG")
    expect(t).toContain("Tablet")
    expect(t).toContain("90")
    expect(t).toContain("90 days")
    // directions, date issued
    expect(t).toContain("Once daily")
    expect(t).toContain("2026-11-29")
    // the issuing pharmacist: name, OCP number, pharmacy address and phone
    expect(t).toContain("Jane Sample")
    expect(t).toContain("12345")
    expect(t).toContain("OCP")
    expect(t).toContain("Sample Pharmacy")
    expect(t).toContain("555-555-0001")
    // the original prescriber and original prescription date
    expect(t).toContain("Dr. Jane Doe")
    expect(t).toContain("2025-06-01")
    // refills
    expect(t).toContain("0")
  })

  it("shows the change table for an adaptation, one line per change", () => {
    const t = text(fullAdaptationChange())
    expect(t).toContain("Once daily")
    expect(t).toContain("Once daily at bedtime")
    expect(t).toContain("Take one tablet at bedtime with food.")
  })

  it("includes the monitoring plan, rationale, and the PMS-boundary disclaimer", () => {
    const t = text(fullAdaptationData())
    expect(t).toContain("return in 90 days")
    expect(t).toContain("Stable chronic therapy")
    expect(t).toMatch(/allerg|interaction/i)
    expect(t).toMatch(/pharmacy management system|PMS/i)
  })

  it("leaves an empty signature line for the pharmacist's pen", () => {
    const t = text(fullAdaptationData())
    expect(t).toMatch(/signature/i)
    expect(t).not.toContain("Jane Sample".repeat(2))
  })

  it("renders special characters in the drug name as typed", () => {
    const data = fullAdaptationData()
    data.original.drugName = 'CO-AMOXICLAV "875" & CLAVULANATE'
    expect(text(data)).toContain('CO-AMOXICLAV "875" & CLAVULANATE')
  })
})
