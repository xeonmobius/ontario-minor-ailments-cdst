// @vitest-environment node
import { readFileSync } from "node:fs"
import { PDFDocument } from "pdf-lib"
import { describe, expect, it } from "vitest"
import { fillMinistryForm, WorksheetNotReadyError } from "@/lib/medscheck/generate"
import { everythingFilledMedsCheckData } from "@/lib/medscheck/fixtures"
import type { MedsCheckFormId } from "@/lib/medscheck/fill"

const template = (form: MedsCheckFormId) => new Uint8Array(readFileSync(`public/medscheck/${form}.pdf`))

describe("fillMinistryForm", () => {
  it("fills the static single-page forms with ordinary boxes", async () => {
    const ack = await PDFDocument.load(await fillMinistryForm("4975-47e", template("4975-47e"), everythingFilledMedsCheckData()))
    expect(ack.getForm().getTextField("page1.patientInformation.lastName").getText()).toBe("SAMPLE")
    const note = await PDFDocument.load(await fillMinistryForm("4976-47e", template("4976-47e"), everythingFilledMedsCheckData()))
    expect(note.getForm().getRadioGroup("page1.medsCheckPro.inspectiongrp").getSelected()).toBe("2")
    expect(note.getForm().getTextField("page1.issues.pharmacistFullName").getText()).toBe("Jane Sample")
  })

  it("fills the ministry's own Record through its data section", async () => {
    const bytes = await fillMinistryForm("4968-47e", template("4968-47e"), everythingFilledMedsCheckData())
    const doc = await PDFDocument.load(bytes)
    expect(doc.getForm().getFields()).toHaveLength(0)
  })

  it("refuses the Worksheet until its rows can be generated", async () => {
    await expect(fillMinistryForm("4967-47e", template("4967-47e"), everythingFilledMedsCheckData())).rejects.toBeInstanceOf(WorksheetNotReadyError)
  })
})
