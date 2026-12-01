import { describe, expect, it } from "vitest"
import { toDataXml } from "@/lib/medscheck/data-xml"
import {
  buildAcknowledgementNode,
  buildNotificationNode,
  buildRecordNode,
  buildWorksheetNode,
  flattenDataPaths,
} from "@/lib/medscheck/build-datasets"
import { fullMedsCheckData, parseDataXml } from "@/lib/medscheck/fixtures"
import { listDataFields } from "@/lib/medscheck/template-fields"

const record = (data = fullMedsCheckData()) =>
  parseDataXml(toDataXml({ form1: buildRecordNode(data) }))

describe("buildRecordNode", () => {
  it("writes the first three medications into the fixed rows and the rest into repeating rows", () => {
    const table = record().querySelector("form1 > page1 > Table1")!
    expect(table.querySelectorAll(":scope > Row1, :scope > Row2, :scope > Row3")).toHaveLength(3)
    expect(table.querySelectorAll(":scope > Row8")).toHaveLength(2)
    expect(table.querySelector("Row1 > Cell1")!.textContent).toBe("ATORVASTATIN 20MG TABLET")
    expect(table.querySelector("Row1 > Cell2")!.textContent).toBe("Cholesterol")
    expect(table.querySelector("Row1 > Cell3")!.textContent).toBe("1 tablet nightly")
    expect(table.querySelector("Row1 > Cell4")!.textContent).toBe("Take at bedtime")
  })

  it("writes zero medications when the list is empty", () => {
    const data = fullMedsCheckData()
    data.medications = []
    expect(record(data).querySelectorAll("Table1 > Row1, Table1 > Row8")).toHaveLength(0)
  })

  it("writes the service type as text and dates as YYYY-MM-DD", () => {
    const doc = record()
    expect(doc.querySelector("page1 > medsCheck")!.textContent).toBe("MedsCheck Annual")
    expect(doc.querySelector("form1 > medsCheckDate")!.textContent).toBe("2026-11-28")
    expect(doc.querySelector("page1 > location")!.textContent).toBe("Pharmacy")
  })

  it("ticks 'not taking any non-prescription products' only when every row is typed as a prescription", () => {
    const allRx = fullMedsCheckData()
    allRx.medications = allRx.medications.map((m) => ({ ...m, type: "rx" }))
    expect(record(allRx).querySelector("knownAllergiesAndIntolerances > patientNotTakingNonPrescriptionProducts")!.textContent).toBe("1")

    const withNatural = fullMedsCheckData()
    expect(record(withNatural).querySelector("knownAllergiesAndIntolerances > patientNotTakingNonPrescriptionProducts")).toBeNull()

    const untyped = fullMedsCheckData()
    untyped.medications = untyped.medications.map((m) => ({ ...m, type: "rx" }))
    untyped.medications[0] = { ...untyped.medications[0], type: null }
    expect(record(untyped).querySelector("knownAllergiesAndIntolerances > patientNotTakingNonPrescriptionProducts")).toBeNull()
  })

  it("joins name, strength and form for the record and skips blank parts", () => {
    const data = fullMedsCheckData()
    data.medications = [{ ...data.medications[0], strength: "", dosageForm: "" }]
    expect(record(data).querySelector("Row1 > Cell1")!.textContent).toBe("ATORVASTATIN")
  })
})

describe("buildAcknowledgementNode", () => {
  it("ticks MedsCheck Annual and writes the acknowledgement date", () => {
    const doc = parseDataXml(toDataXml({ form1: buildAcknowledgementNode(fullMedsCheckData()) }))
    expect(doc.querySelector("services > service > medsCheckAnnual")!.textContent).toBe("1")
    expect(doc.querySelector("signature > Date")!.textContent).toBe("2026-11-28")
    expect(doc.querySelector("patientInformation > lastName")!.textContent).toBe("SAMPLE")
    expect(doc.querySelector("pharmacyInformation > pharmacyName")!.textContent).toBe("Sample Pharmacy")
  })
})

describe("buildNotificationNode", () => {
  it("is 2 with the issue text when there are issues", () => {
    const data = fullMedsCheckData()
    const doc = parseDataXml(toDataXml({ form1: buildNotificationNode(data) }))
    expect(doc.querySelector("medsCheckPro > inspectiongrp")!.textContent).toBe("2")
    const issues = doc.querySelector("issues > issues")!.textContent!
    expect(issues).toContain(data.issues[0].issueType)
    expect(issues).toContain(data.issues[0].suggestedTherapy)
    expect(doc.querySelector("address > to")!.textContent).toBe("Jane Doe")
  })

  it("is 1 when there are no issues", () => {
    const data = fullMedsCheckData()
    data.noTherapeuticIssues = true
    data.issues = []
    const doc = parseDataXml(toDataXml({ form1: buildNotificationNode(data) }))
    expect(doc.querySelector("medsCheckPro > inspectiongrp")!.textContent).toBe("1")
    expect(doc.querySelector("issues > issues")).toBeNull()
  })
})

describe("buildWorksheetNode", () => {
  it("writes the pharmacist, the service type and one medication element per medication", () => {
    const doc = parseDataXml(toDataXml({ form1: buildWorksheetNode(fullMedsCheckData()) }))
    expect(doc.querySelector("page3 > preparedBy > pharmacistFullName")!.textContent).toBe("Sample, Jane")
    expect(doc.querySelector("page3 > preparedBy > ocpNumber")!.textContent).toBe("12345")
    expect(doc.querySelector("page1 > patientInformation > medsCheck")!.textContent).toBe("MedsCheck Annual")
    expect(doc.querySelectorAll("page2 > currentMedication > medication")).toHaveLength(5)
    expect(doc.querySelector("page1 > interview > pharmacy > pharmacy")!.textContent).toBe("1")
  })

  it("writes a lifestyle detail only when its answer is yes", () => {
    const data = fullMedsCheckData()
    data.lifestyle.alcohol = { key: "alcohol", answer: "no", detail: "" }
    data.lifestyle.tobacco = { key: "tobacco", answer: "yes", detail: "10" }
    const doc = parseDataXml(toDataXml({ form1: buildWorksheetNode(data) }))
    const lifestyle = doc.querySelector("page1 > lifeStyleInformation")!
    expect(lifestyle.querySelector("tobacco > cigarettesPerDay")!.textContent).toBe("10")
    expect(lifestyle.querySelector("alcohol > frequency")).toBeNull()
    expect(lifestyle.querySelector("alcohol > inspectiongrp > no")!.textContent).toBe("1")
  })

  it("writes a characteristic detail only when ticked", () => {
    const data = fullMedsCheckData()
    const doc = parseDataXml(toDataXml({ form1: buildWorksheetNode(data) }))
    const chars = doc.querySelector("page1 > clinicalNeedForService > patientCharacteristics")!
    expect(chars.querySelector("chronic > threeOrMoreChronicMeds")!.textContent).toBe("1")
    expect(chars.querySelector("multipleAcute")).toBeNull()
  })
})

describe("flattenDataPaths", () => {
  it("lists every element the serializer emits, a repeating row once", () => {
    const paths = flattenDataPaths({ a: { b: "x" }, c: [{ d: "1" }, { d: "2" }], e: "" })
    expect(paths).toEqual(["a", "a.b", "c", "c.d"])
  })
})

describe("listDataFields", () => {
  it("skips buttons, unbound fields and unnamed wrappers", () => {
    const xml = `<template><subform name="form1"><subform name="page1"><subform><field name="to"><ui><textEdit/></ui></field></subform>
      <field name="ok"><ui><textEdit/></ui><bind match="global"/></field>
      <field name="unbound"><ui><textEdit/></ui><bind match="none"/></field>
      <field name="btn"><ui><button/></ui></field>
      <field name="ro" access="readOnly"><ui><textEdit/></ui><bind match="global"/></field>
      </subform></subform></template>`
    expect(listDataFields(xml)).toEqual([
      { path: "page1.to", name: "to", readOnly: false },
      { path: "page1.ok", name: "ok", readOnly: false },
      { path: "page1.ro", name: "ro", readOnly: true },
    ])
  })
})
