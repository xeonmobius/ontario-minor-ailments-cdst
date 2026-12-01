// @vitest-environment node
import { readFileSync } from "node:fs"
import { PDFDict, PDFDocument, PDFName, PDFRawStream } from "pdf-lib"
import { inflateSync } from "node:zlib"
import { describe, expect, it } from "vitest"
import { fillStaticForm } from "@/lib/medscheck/fill-static"
import { buildDatasetsNode } from "@/lib/medscheck/build-datasets"
import { flattenFormValues, STATIC_FIELDS } from "@/lib/medscheck/static-forms"
import { everythingFilledMedsCheckData } from "@/lib/medscheck/fixtures"

const artwork = (form: "4975-47e" | "4976-47e") =>
  new Uint8Array(readFileSync(`public/medscheck/${form}.pdf`))

/** The decompressed drawing commands a PDF viewer shows for one text box. */
function appearanceCommands(doc: PDFDocument, name: string): string {
  const widget = doc.getForm().getTextField(name).acroField.getWidgets()[0]
  const stream = widget.dict.lookup(PDFName.of("AP"), PDFDict).lookup(PDFName.of("N")) as PDFRawStream
  const bytes = stream.getContents()
  return new TextDecoder("latin1").decode(stream.dict.get(PDFName.of("Filter")) ? inflateSync(bytes) : bytes)
}

async function filled(form: "4975-47e" | "4976-47e", values: Record<string, string>) {
  const bytes = await fillStaticForm(artwork(form), form, values)
  const doc = await PDFDocument.load(bytes)
  return { doc, form: doc.getForm() }
}

/** A real 120x40 PNG of a pen stroke, as the signature pad produces. */
const signatureDataUrl = `data:image/png;base64,${readFileSync("src/__tests__/fixtures/signature-stroke.png").toString("base64")}`

describe("fillStaticForm", () => {
  it("places the patient's drawn signature inside the acknowledgement's signature box", async () => {
    const bare = await filled("4975-47e", {})
    const signed = await filled("4975-47e", { "page1.signature.patientsSignature": signatureDataUrl })
    const images = (doc: PDFDocument) => doc.getPage(0).node.Resources()!.lookup(PDFName.of("XObject"), PDFDict)!.keys()
    expect(images(signed.doc).length).toBe(images(bare.doc).length + 1)
    const box = STATIC_FIELDS["4975-47e"]!.find((f) => f.name === "page1.signature.patientsSignature")!
    expect(box.kind).toBe("signature")
    if (box.kind === "signature") expect(box.rect.width).toBeGreaterThan(400)
  })

  it("ignores anything that is not a PNG image for the signature box", async () => {
    const { doc } = await filled("4975-47e", { "page1.signature.patientsSignature": "not an image" })
    const bare = await filled("4975-47e", {})
    const count = (d: PDFDocument) => d.getPage(0).node.Resources()!.lookup(PDFName.of("XObject"), PDFDict)!.keys().length
    expect(count(doc)).toBe(count(bare.doc))
  })

  it("writes each value into the box named by its ministry path", async () => {
    const values = flattenFormValues(buildDatasetsNode("4975-47e", everythingFilledMedsCheckData()))
    const { form } = await filled("4975-47e", values)
    expect(form.getTextField("page1.patientInformation.lastName").getText()).toBe("SAMPLE")
    expect(form.getTextField("page1.pharmacyInformation.pharmacyName").getText()).toBe("Sample Pharmacy")
    expect(form.getCheckBox("page1.services.service.medsCheckAnnual").isChecked()).toBe(true)
  })

  it("shows dates the way the ministry form shows them", async () => {
    const { form } = await filled("4975-47e", { "page1.signature.Date": "2026-11-28" })
    expect(form.getTextField("page1.signature.Date").getText()).toBe("2026/11/28")
  })

  it("leaves a box out entirely when the ministry path has no value", async () => {
    const { form } = await filled("4975-47e", { "page1.signature.comments": "note only" })
    expect(() => form.getTextField("page1.patientInformation.lastName")).toThrow()
  })

  it("escapes nothing twice and keeps characters that are special in PDF strings", async () => {
    const { form } = await filled("4976-47e", { "page1.address.to": "Dr. (A) \\ B" })
    expect(form.getTextField("page1.address.to").getText()).toBe("Dr. (A) \\ B")
  })

  it("selects the notification statement that matches the review", async () => {
    const noIssues = await filled("4976-47e", { "page1.medsCheckPro.inspectiongrp": "1" })
    expect(noIssues.form.getRadioGroup("page1.medsCheckPro.inspectiongrp").getSelected()).toBe("1")
    const withIssues = await filled("4976-47e", { "page1.medsCheckPro.inspectiongrp": "2" })
    expect(withIssues.form.getRadioGroup("page1.medsCheckPro.inspectiongrp").getSelected()).toBe("2")
  })

  it("shrinks long text instead of hiding it", async () => {
    const long = "Non-compliance; patient is refusing to take the drug, or not taking it properly: misses the evening dose. ".repeat(10)
    const { form } = await filled("4976-47e", { "page1.issues.issues": long })
    const appearance = form.getTextField("page1.issues.issues").acroField.getDefaultAppearance() ?? ""
    const size = Number(/([\d.]+) Tf/.exec(appearance)?.[1] ?? "0")
    expect(size).toBeLessThan(12)
    expect(size).toBeGreaterThanOrEqual(7)
  })

  it("stores Times as the box font, so a viewer that redraws a box keeps the ministry's typeface", async () => {
    const { doc, form } = await filled("4975-47e", { "page1.signature.Date": "2026-11-28" })
    expect(form.getTextField("page1.signature.Date").acroField.getDefaultAppearance()).toMatch(/Times-Roman 12 Tf/)
    const acro = doc.catalog.getOrCreateAcroForm().dict
    const dr = acro.lookup(PDFName.of("DR"), PDFDict)
    const times = dr.lookup(PDFName.of("Font"), PDFDict).lookup(PDFName.of("Times-Roman"), PDFDict)
    expect(times.lookup(PDFName.of("BaseFont"))?.toString()).toBe("/Times-Roman")
    // and the drawing the viewer shows carries the value, in Times, not the library's default
    const drawing = appearanceCommands(doc, "page1.signature.Date")
    expect(drawing).toMatch(/Times-Roman 12 Tf/)
    expect(drawing).not.toMatch(/Helv/)
    expect(drawing).not.toMatch(/<> Tj/)

  })

  it("draws no extra box outline over the ministry's own", async () => {
    const { doc } = await filled("4975-47e", { "page1.services.service.medsCheckAnnual": "1" })
    const widget = doc.getForm().getCheckBox("page1.services.service.medsCheckAnnual").acroField.getWidgets()[0]
    expect(widget.getBorderStyle()).toBeUndefined()
  })
})
