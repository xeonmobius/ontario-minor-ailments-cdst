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

async function fillOriginalAndPatient(flow: "renew" | "adapt", opts: { controlled?: boolean } = {}) {
  // Step 1: original prescription
  await userEvent.type(screen.getByLabelText("Drug name"), "ATORVASTATIN")
  await userEvent.type(screen.getByLabelText("Original prescriber's name"), "Dr. Jane Doe")
  await userEvent.type(screen.getByLabelText("Prescriber phone or fax"), "555-555-5556")
  await userEvent.type(screen.getByLabelText("Date the prescription was written"), "2025-06-01")
  await userEvent.selectOptions(screen.getByLabelText("How you have the original prescription"), "in_hand")
  await userEvent.click(screen.getByRole("button", { name: "Next" }))
  // Step 2: patient
  await userEvent.type(screen.getByLabelText("Patient's name"), "SAMPLE FAKE")
  await userEvent.type(screen.getByLabelText("Patient's address"), "2 Test St")
  await userEvent.click(screen.getByRole("button", { name: "Next" }))
  // Step 3: controlled substance
  if (opts.controlled) {
    await userEvent.click(screen.getByRole("checkbox", { name: /controlled substance/i }))
  }
  await userEvent.click(screen.getByRole("button", { name: "Next" }))
  void flow
}

describe("the two flows", () => {
  it("the renewal flow shows quantity fields and the adaptation flow shows the change table", async () => {
    render(<RenewalWizard pharmacy={pharmacy} />)
    await fillOriginalAndPatient("renew")
    expect(screen.getByLabelText("Days supply")).toBeInTheDocument()
    expect(screen.queryByLabelText("New route")).toBeNull()
    cleanup()

    render(<AdaptationWizard pharmacy={pharmacy} />)
    await fillOriginalAndPatient("adapt")
    expect(screen.getByLabelText("New route")).toBeInTheDocument()
    expect(screen.queryByLabelText("Days supply")).toBeNull()
  })

  it("disables the route change for a controlled substance", async () => {
    render(<AdaptationWizard pharmacy={pharmacy} />)
    await fillOriginalAndPatient("adapt", { controlled: true })
    expect(screen.getByLabelText("New route")).toBeDisabled()
    expect(screen.getByText(/route of a controlled substance cannot be changed/i)).toBeInTheDocument()
  })

  it("cannot reach Notify until consent is confirmed", async () => {
    render(<RenewalWizard pharmacy={pharmacy} />)
    await fillOriginalAndPatient("renew")
    await userEvent.type(screen.getByLabelText("Quantity to renew"), "90")
    await userEvent.type(screen.getByLabelText("Days supply"), "90")
    await userEvent.type(screen.getByLabelText("Why continuing therapy without a new prescriber assessment is safe"), "Stable therapy; prescriber on leave.")
    // consent unticked
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled()
    await userEvent.click(screen.getByRole("checkbox", { name: /informed consent/ }))
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled()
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
    await fillOriginalAndPatient("renew")
    await userEvent.type(screen.getByLabelText("Quantity to renew"), "90")
    await userEvent.type(screen.getByLabelText("Days supply"), "90")
    await userEvent.type(screen.getByLabelText("Why continuing therapy without a new prescriber assessment is safe"), "Stable therapy; prescriber on leave.")
    await userEvent.click(screen.getByRole("checkbox", { name: /informed consent/ }))
    await userEvent.click(screen.getByRole("button", { name: "Next" }))
    await userEvent.type(screen.getByLabelText("Prescriber to notify"), "Dr. Jane Doe")
    await userEvent.type(screen.getByLabelText("Prescriber phone or fax"), "555-555-5556")
    await userEvent.click(screen.getByRole("checkbox", { name: /advised the patient/i }))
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
