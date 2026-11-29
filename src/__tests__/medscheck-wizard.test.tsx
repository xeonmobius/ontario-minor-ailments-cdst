import { afterEach, describe, expect, it, vi } from "vitest"
import type { ReactNode } from "react"

// The real pad needs a canvas; a stub stands in and reports a signature when "Draw signature" is pressed.
const { SignaturePadStub } = vi.hoisted(() => ({
  SignaturePadStub: vi.fn<(props: { onChange: (d: string | null) => void; ariaLabel?: string }) => ReactNode>(),
}))
vi.mock("next/dynamic", () => ({ default: () => SignaturePadStub }))
import { cleanup, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MedsCheckWizard } from "@/components/medscheck/medscheck-wizard"

afterEach(() => {
  cleanup()
  SignaturePadStub.mockReset()
})

const PNG = "data:image/png;base64,iVBORw0KGgo="
function stubPad() {
  SignaturePadStub.mockImplementation(
    (props) =>
      (
        <button type="button" onClick={() => props.onChange(PNG)}>
          Draw signature
        </button>
      ) as unknown as ReactNode,
  )
}

const pharmacy = {
  pharmacyName: "Sample Pharmacy",
  address: "1 Test St",
  city: "Town",
  province: "ON",
  postalCode: "A1A1A1",
  phone: "555-555-0001",
  fax: "555-555-0002",
  pharmacistName: "Jane Doe",
  provincialLicense: "12345",
  registrationNumber: "",
}

describe("MedsCheckWizard", () => {
  it("does not leave the patient step until the patient or agent has signed", async () => {
    stubPad()
    render(<MedsCheckWizard pharmacy={pharmacy} />)
    expect(screen.getByText("Patient Acknowledgement")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled()
    await userEvent.click(screen.getByRole("button", { name: "Draw signature" }))
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled()
  })

  it("lets the pharmacist record that the patient will sign the printed form instead", async () => {
    stubPad()
    render(<MedsCheckWizard pharmacy={pharmacy} />)
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled()
    await userEvent.click(screen.getByRole("button", { name: "Skip: patient will sign the printed form with a pen" }))
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled()
    expect(screen.getByText(/both sign the printed forms with a pen/)).toBeInTheDocument()
  })

  it("keeps what was typed when going back a step", async () => {
    render(<MedsCheckWizard pharmacy={pharmacy} />)
    stubPad()
    await userEvent.type(screen.getByLabelText("Patient last name"), "SMITH")
    await userEvent.click(screen.getByRole("button", { name: "Draw signature" }))
    await userEvent.click(screen.getByRole("button", { name: "Next" }))
    expect(screen.getByLabelText("Paste from the pharmacy system")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Back" }))
    expect(screen.getByLabelText("Patient last name")).toHaveValue("SMITH")
  })

  it("shows all four steps in order", async () => {
    render(<MedsCheckWizard pharmacy={pharmacy} />)
    const steps = within(screen.getByRole("list", { name: "Steps" }))
    for (const label of ["Patient", "Medications", "Review notes", "Generate"]) {
      expect(steps.getByText(label)).toBeInTheDocument()
    }
  })

  it("keeps what is typed for the caregiver and the primary care provider", async () => {
    render(<MedsCheckWizard pharmacy={pharmacy} />)
    await userEvent.type(screen.getByLabelText(/^Caregiver last name/), "AGENT")
    await userEvent.type(screen.getByLabelText(/^Primary care provider first name/), "JANE")
    await userEvent.type(screen.getByLabelText("Primary care provider fax number"), "5551234567")
    expect(screen.getByLabelText(/^Caregiver last name/)).toHaveValue("AGENT")
    expect(screen.getByLabelText(/^Primary care provider first name/)).toHaveValue("JANE")
    expect(screen.getByLabelText("Primary care provider fax number")).toHaveValue("5551234567")
  })

  it("never logs patient data", async () => {
    stubPad()
    const log = vi.spyOn(console, "log").mockImplementation(() => {})
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    render(<MedsCheckWizard pharmacy={pharmacy} />)
    await userEvent.type(screen.getByLabelText("Patient last name"), "PRIVATE-NAME")
    expect([...log.mock.calls, ...error.mock.calls].flat().join(" ")).not.toContain("PRIVATE-NAME")
    log.mockRestore()
    error.mockRestore()
  })
})
