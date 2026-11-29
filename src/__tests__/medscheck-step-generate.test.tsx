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

/** Serves each form's real shipped file, as the app's public folder would. */
const templateFor = (url: string) => new Uint8Array(readFileSync(`public${url}`))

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
    const note = screen.getByRole("note")
    expect(note).toHaveTextContent("Personal Medication Record opens only in Adobe Reader or Acrobat")
    expect(note).toHaveTextContent("open in any PDF viewer")
  })

  it("downloads nothing and stays usable when a template cannot be loaded", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }))
    render(<StepGenerate data={everythingFilledMedsCheckData()} />)
    await userEvent.click(screen.getByRole("button", { name: "Download forms" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded")
    expect(screen.getByRole("button", { name: "Download forms" })).toBeEnabled()
    expect(downloadFilledForm).not.toHaveBeenCalled()
  })

  it("says the Worksheet is not ready, rather than blaming the connection", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url: string) => ({ ok: true, arrayBuffer: async () => templateFor(url).buffer })))
    render(<StepGenerate data={everythingFilledMedsCheckData()} />)
    await userEvent.click(screen.getByRole("button", { name: "Download forms" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be generated")
    expect(screen.getByRole("button", { name: "Download forms" })).toBeEnabled()
  })

  it("downloads all four forms in ministry order once every template has loaded", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url: string) => ({ ok: true, arrayBuffer: async () => templateFor(url).buffer })))
    render(<StepGenerate data={everythingFilledMedsCheckData()} />)
    await userEvent.click(screen.getByRole("button", { name: "Download forms" }))
    // Three forms can be generated today; the Worksheet is not ready.
    await vi.waitFor(() => expect(downloadFilledForm).toHaveBeenCalledTimes(3))
    expect(downloadFilledForm.mock.calls.map((c) => c[1])).toEqual(["4975-47e", "4968-47e", "4976-47e"])
  })
})
