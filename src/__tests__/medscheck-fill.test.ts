// @vitest-environment node
import { readFileSync } from "node:fs"
import { PDFDocument, PDFName } from "pdf-lib"
import { describe, expect, it, vi } from "vitest"
import {
  fillTemplate,
  readTemplatePacket,
  loadTemplate,
  isLockedFormError,
  MedscheckTemplateError,
} from "@/lib/medscheck/fill"

const template = new Uint8Array(readFileSync("public/medscheck/4968-47e.pdf"))
const xml =
  '<xfa:datasets xmlns:xfa="http://www.xfa.org/schema/xfa-data/1/"><xfa:data><form1><page1><patientInformation><lastName>TEST</lastName></patientInformation></page1></form1></xfa:data></xfa:datasets>'

describe("fillTemplate", () => {
  it("replaces the data section and leaves every other packet unchanged", async () => {
    const before = await readTemplatePacket(template, "template")
    const filled = await fillTemplate(template, xml)
    expect(await readTemplatePacket(filled, "datasets")).toContain("<lastName>TEST</lastName>")
    expect(await readTemplatePacket(filled, "template")).toBe(before)
  })

  it("writes a file that reloads and still exposes an XFA form", async () => {
    const filled = await fillTemplate(template, xml)
    const doc = await PDFDocument.load(filled)
    expect(doc.catalog.getOrCreateAcroForm().dict.get(PDFName.of("XFA"))).toBeDefined()
  })
})

describe("loadTemplate", () => {
  it("throws MedscheckTemplateError when a template cannot be fetched", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404 }))
    await expect(loadTemplate("4968-47e")).rejects.toBeInstanceOf(MedscheckTemplateError)
    vi.unstubAllGlobals()
  })

  it("treats a plain error with the library's encryption message as a locked form", () => {
    expect(isLockedFormError(new Error("Input document to `PDFDocument.load` is encrypted."))).toBe(true)
    expect(isLockedFormError(new Error("Input document to `PDFDocument.load` is encrypted"))).toBe(true)
    expect(isLockedFormError(new Error("Unexpected end of file"))).toBe(false)
    expect(isLockedFormError("encrypted")).toBe(false)
  })
})
