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

import { AdaptationNotificationPdf } from "@/components/adaptation/adaptation-notification-pdf"
import { fullAdaptationChange, fullAdaptationData } from "@/lib/adaptation/fixtures"
import type { AdaptationData } from "@/types"

const text = (data: AdaptationData) => {
  const { container } = render(<AdaptationNotificationPdf data={data} />)
  return container.textContent ?? ""
}

beforeEach(cleanup)

describe("AdaptationNotificationPdf", () => {
  it("is addressed to the original prescriber and states what was done", () => {
    const t = text(fullAdaptationData())
    expect(t).toContain("Dr. Jane Doe")
    expect(t).toContain("555-555-5556")
    expect(t).toContain("SAMPLE FAKE")
    expect(t).toContain("ATORVASTATIN")
    expect(t).toContain("Renewed")
    expect(t).toContain("90 days")
  })

  it("carries the rationale and monitoring plan for a renewal", () => {
    const t = text(fullAdaptationData())
    expect(t).toContain("Stable chronic therapy")
    expect(t).toContain("return in 90 days")
  })

  it("carries the change and its rationale for an adaptation", () => {
    const t = text(fullAdaptationChange())
    expect(t).toContain("Once daily at bedtime")
    expect(t).toContain("morning dizziness")
    expect(t).toContain("Take one tablet at bedtime with food.")
  })

  it("always prints a second copy for the primary care provider", () => {
    const t = text(fullAdaptationData())
    expect(t).toMatch(/primary care provider/i)
    // Both copy blocks exist even when the PCP is the same person.
    expect(t.match(/Dr\. Jane Doe/g)?.length ?? 0).toBeGreaterThanOrEqual(2)
  })

  it("leaves the PCP copy addressable by hand when no PCP is named", () => {
    const data = fullAdaptationData()
    data.notification.pcpName = ""
    data.notification.pcpContact = ""
    const t = text(data)
    expect(t).toMatch(/primary care provider/i)
    expect(t).toContain("Copy — Primary Care Provider")
  })

  it("states the delivery method and that no response is implied", () => {
    const t = text(fullAdaptationData())
    expect(t).toMatch(/fax/i)
    expect(t).toMatch(/for your (records|information)|no response/i)
  })

  it("includes the date and the PMS-boundary disclaimer", () => {
    const t = text(fullAdaptationData())
    expect(t).toContain("2026-11-29")
    expect(t).toMatch(/pharmacy management system/i)
  })
})
