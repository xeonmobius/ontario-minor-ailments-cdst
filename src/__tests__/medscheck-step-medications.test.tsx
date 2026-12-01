import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { newMedication } from "@/lib/medscheck/defaults"
import userEvent from "@testing-library/user-event"
import { StepMedications } from "@/components/medscheck/step-medications"
import { createEmptyMedsCheck } from "@/lib/medscheck/defaults"

afterEach(cleanup)

const input = { pharmacistName: "Jane Doe", pharmacistLicense: "1", pharmacy: null, today: "2026-11-28" }

describe("StepMedications", () => {
  it("pasted text becomes rows the pharmacist can see and delete", async () => {
    const onChange = vi.fn()
    render(<StepMedications data={createEmptyMedsCheck(input)} onChange={onChange} />)
    await userEvent.type(
      screen.getByLabelText("Paste from the pharmacy system"),
      "ATORVASTATIN 20MG\t20mg\ttablet\t1 tab nightly",
    )
    await userEvent.click(screen.getByRole("button", { name: "Add pasted rows" }))
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        medications: [expect.objectContaining({ name: "ATORVASTATIN 20MG", strength: "20mg", directions: "1 tab nightly" })],
      }),
    )
  })

  it("adds nothing when the paste box is empty", async () => {
    const onChange = vi.fn()
    render(<StepMedications data={createEmptyMedsCheck(input)} onChange={onChange} />)
    await userEvent.click(screen.getByRole("button", { name: "Add pasted rows" }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it("Enter in the new-row directions field adds the row", async () => {
    const onChange = vi.fn()
    render(<StepMedications data={createEmptyMedsCheck(input)} onChange={onChange} />)
    await userEvent.type(screen.getByLabelText("New medication name"), "METFORMIN 500MG")
    await userEvent.type(screen.getByLabelText("New medication directions"), "1 tab BID{Enter}")
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ medications: [expect.objectContaining({ name: "METFORMIN 500MG", directions: "1 tab BID" })] }),
    )
  })

  it("shows the eligibility warning for fewer than three prescriptions, and records the confirmation", () => {
    const data = createEmptyMedsCheck(input)
    const onChange = vi.fn()
    data.medications = [{ ...newMedication(), id: "m1", name: "A", type: "rx" }]
    render(<StepMedications data={data} onChange={onChange} />)
    expect(screen.getByRole("alert")).toHaveTextContent("MedsCheck Annual requires three or more prescription medications")
    fireEvent.click(screen.getByRole("checkbox", { name: "I confirm this patient qualifies" }))
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ eligibilityConfirmed: true }))
  })

  it("shows no eligibility warning for three prescriptions", () => {
    const data = createEmptyMedsCheck(input)
    data.medications = ["A", "B", "C"].map((name, i) => ({ ...newMedication(), id: `m${i}`, name, type: "rx" as const }))
    render(<StepMedications data={data} onChange={vi.fn()} />)
    expect(screen.queryByRole("alert")).toBeNull()
  })
})
