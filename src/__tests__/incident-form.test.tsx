import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { IncidentForm } from "@/components/incidents/incident-form"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

vi.mock("@/lib/incidents/actions", () => ({
  createIncidentAction: vi.fn(),
  updateIncidentAction: vi.fn(),
}))

describe("IncidentForm", () => {
  afterEach(cleanup)

  it("shows Degree of harm for Medication Incident and omits it for Near Miss", () => {
    render(<IncidentForm />)

    expect(screen.getByLabelText(/12\. degree of harm/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("radio", { name: /near miss/i }))
    expect(screen.queryByLabelText(/12\. degree of harm/i)).toBeNull()
  })

  it("warns when description contains an OHIP number or email", () => {
    render(<IncidentForm />)

    const textarea = screen.getByLabelText(/13\. incident description/i)
    fireEvent.change(textarea, {
      target: { value: "Patient OHIP 1234-567-890 AB, email test@example.com" },
    })

    expect(screen.getByText(/possible personal identifier detected/i)).toBeInTheDocument()
    expect(screen.getByText(/10-digit ohip/i)).toBeInTheDocument()
    expect(screen.getByText(/email address/i)).toBeInTheDocument()
  })

  it("makes 'None of the above' mutually exclusive with other associated factors", () => {
    render(<IncidentForm />)

    const centralFill = screen.getByRole("checkbox", { name: /central fill/i })
    const noneAbove = screen.getByRole("checkbox", { name: /none of the above/i })

    fireEvent.click(centralFill)
    expect(centralFill).toBeChecked()

    fireEvent.click(noneAbove)
    expect(noneAbove).toBeChecked()
    expect(centralFill).not.toBeChecked()
  })
})
