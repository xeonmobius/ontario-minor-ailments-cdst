import { describe, expect, it, vi, afterEach } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { readFileSync } from "node:fs"
import userEvent from "@testing-library/user-event"
import { everythingFilledMedsCheckData } from "@/lib/medscheck/fixtures"

const { downloadFilledForm } = vi.hoisted(() => ({ downloadFilledForm: vi.fn() }))
vi.mock("@/lib/medscheck/fill", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/medscheck/fill")>()),
  downloadFilledForm,
}))

import { StepGenerate } from "@/components/medscheck/step-generate"

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  downloadFilledForm.mockClear()
})

// Every form in this test reuses the unencrypted Record: the step only needs bytes to pass on.
const templateBytes = () => new Uint8Array(readFileSync("public/medscheck/4968-47e.pdf"))

describe("StepGenerate", () => {
  it("blocks when validation fails and names the missing fields", () => {
    const data = everythingFilledMedsCheckData()
    data.patient.lastName = ""
    data.provider.faxNumber = ""
    render(<StepGenerate data={data} />)
    expect(screen.getByRole("button", { name: "Download forms" })).toBeDisabled()
    const list = screen.getByRole("region", { name: "Missing information" })
    expect(list).toHaveTextContent("Patient last name")
    expect(list).toHaveTextContent("Primary care provider fax number")
  })

  it("states that the forms open only in Adobe Reader", () => {
    render(<StepGenerate data={everythingFilledMedsCheckData()} />)
    expect(screen.getByText(/open only in Adobe Reader or Acrobat/i)).toBeInTheDocument()
  })

  it("downloads nothing and stays usable when a template cannot be loaded", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }))
    render(<StepGenerate data={everythingFilledMedsCheckData()} />)
    await userEvent.click(screen.getByRole("button", { name: "Download forms" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded")
    expect(screen.getByRole("button", { name: "Download forms" })).toBeEnabled()
    expect(downloadFilledForm).not.toHaveBeenCalled()
  })

  it("says a form is locked, rather than blaming the connection, when a template is encrypted", async () => {
    // The real Acknowledgement is encrypted; load it so the test uses the library's real error.
    const locked = readFileSync("public/medscheck/4975-47e.pdf")
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new Uint8Array(locked).buffer }),
    )
    render(<StepGenerate data={everythingFilledMedsCheckData()} />)
    await userEvent.click(screen.getByRole("button", { name: "Download forms" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("locked")
    expect(downloadFilledForm).not.toHaveBeenCalled()
  })

  it("downloads all four forms in ministry order once every template has loaded", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new Uint8Array(templateBytes()).buffer }))
    render(<StepGenerate data={everythingFilledMedsCheckData()} />)
    await userEvent.click(screen.getByRole("button", { name: "Download forms" }))
    await vi.waitFor(() => expect(downloadFilledForm).toHaveBeenCalledTimes(4))
    expect(downloadFilledForm.mock.calls.map((c) => c[1])).toEqual(["4975-47e", "4967-47e", "4968-47e", "4976-47e"])
  })
})
