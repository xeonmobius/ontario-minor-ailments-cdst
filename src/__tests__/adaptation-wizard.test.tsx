import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ReactNode } from "react"

const FAKE_BYTES = new Uint8Array([37])
const { downloadPdf, recordAdaptationPerformed } = vi.hoisted(() => ({
  downloadPdf: vi.fn().mockResolvedValue(new Uint8Array([37])),
  recordAdaptationPerformed: vi.fn(),
}))
vi.mock("@/lib/pdf-helpers", () => ({ downloadPdf }))
vi.mock("@/lib/adaptation-actions", () => ({ recordAdaptationPerformed }))
vi.mock("@react-pdf/renderer", () => ({
  Document: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Page: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  View: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  StyleSheet: { create: <T,>(s: T): T => s },
}))

import { RenewalWizard } from "@/components/adaptation/renewal-wizard"
import { AdaptationWizard } from "@/components/adaptation/adaptation-wizard"

afterEach(() => {
  cleanup()
  downloadPdf.mockReset()
  downloadPdf.mockResolvedValue(FAKE_BYTES)
  recordAdaptationPerformed.mockReset()
})

const pharmacy = {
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
}

async function fillStep1(opts: { controlled?: boolean } = {}) {
  await userEvent.type(screen.getByLabelText("Patient's name"), "SAMPLE FAKE")
  await userEvent.type(screen.getByLabelText("Patient's address"), "2 Test St")
  await userEvent.type(screen.getByLabelText("Drug name & strength"), "ATORVASTATIN 20MG")
  await userEvent.type(screen.getByLabelText("Date written"), "2025-06-01")
  await userEvent.type(screen.getByLabelText("Original prescriber"), "Dr. Jane Doe")
  await userEvent.type(screen.getByLabelText("Prescriber phone or fax"), "555-555-5556")
  if (opts.controlled) {
    await userEvent.click(screen.getByRole("checkbox", { name: /controlled substance/i }))
  }
  await userEvent.click(screen.getByRole("button", { name: "Next" }))
}

describe("the two flows (2-step streamlined)", () => {
  it("renewal shows quantity fields and adaptation shows element toggles", async () => {
    render(<RenewalWizard pharmacy={pharmacy} />)
    await fillStep1()
    expect(screen.getByLabelText("Days supply")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Route" })).toBeNull()
    cleanup()

    render(<AdaptationWizard pharmacy={pharmacy} />)
    await fillStep1()
    expect(screen.getByRole("button", { name: "Route" })).toBeInTheDocument()
    expect(screen.queryByLabelText("Days supply")).toBeNull()
  })

  it("disables the route change for a controlled substance", async () => {
    render(<AdaptationWizard pharmacy={pharmacy} />)
    await fillStep1({ controlled: true })
    expect(screen.getByRole("button", { name: "Route" })).toBeDisabled()
    expect(screen.getByText(/route of a controlled substance cannot be changed under OCP rules/i)).toBeInTheDocument()
  })

  it("auto-fills prescriber notification from step 1 and gates download until consent + patient advised", async () => {
    render(<RenewalWizard pharmacy={pharmacy} />)
    await fillStep1()

    expect(screen.getByText("Dr. Jane Doe")).toBeInTheDocument()
    expect(screen.getByText(/555-555-5556/)).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText("Quantity to renew"), "90")
    await userEvent.type(screen.getByLabelText("Days supply"), "90")
    await userEvent.click(
      screen.getByRole("button", { name: /Stable chronic therapy/i }),
    )

    // Still disabled without consent + patient advised
    expect(screen.getByRole("button", { name: "Download both documents" })).toBeDisabled()

    await userEvent.click(screen.getByRole("checkbox", { name: /informed consent/i }))
    expect(screen.getByRole("button", { name: "Download both documents" })).toBeDisabled()

    await userEvent.click(screen.getByRole("checkbox", { name: /any pharmacy/i }))
    expect(screen.getByRole("button", { name: "Download both documents" })).toBeEnabled()
  })

  it("leaves nothing behind when unmounted", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {})
    const setItem = vi.spyOn(Storage.prototype, "setItem")
    const { unmount } = render(<RenewalWizard pharmacy={pharmacy} />)
    unmount()
    expect(setItem).not.toHaveBeenCalled()
    log.mockRestore()
    setItem.mockRestore()
  })

  it("downloads both PDFs and records the audit event with no patient data", async () => {
    recordAdaptationPerformed.mockResolvedValue({ ok: true })
    render(<RenewalWizard pharmacy={pharmacy} />)
    await fillStep1()

    await userEvent.type(screen.getByLabelText("Quantity to renew"), "90")
    await userEvent.type(screen.getByLabelText("Days supply"), "90")
    await userEvent.click(
      screen.getByRole("button", { name: /Stable chronic therapy/i }),
    )
    await userEvent.click(screen.getByRole("checkbox", { name: /informed consent/i }))
    await userEvent.click(screen.getByRole("checkbox", { name: /any pharmacy/i }))
    await userEvent.click(screen.getByRole("button", { name: "Download both documents" }))

    await vi.waitFor(() => expect(downloadPdf).toHaveBeenCalledTimes(2))
    expect(recordAdaptationPerformed).toHaveBeenCalledWith({
      serviceType: "renewal",
      prescriberNotified: true,
      notificationFingerprint: expect.stringMatching(/^[0-9a-f]{64}$/),
    })
    const input = JSON.stringify(recordAdaptationPerformed.mock.calls[0][0])
    expect(input).not.toMatch(/SAMPLE|FAKE|ATORVASTATIN|Jane/)
    expect(await screen.findByText(/Recorded in the audit log/)).toBeInTheDocument()
  })
})
