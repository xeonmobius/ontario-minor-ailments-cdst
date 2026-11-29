import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { MEDSCHECK_FORM_IDS, readTemplatePacket, type MedsCheckFormId } from "@/lib/medscheck/fill"
import { buildDatasets } from "@/lib/medscheck/build-datasets"
import { listDataFields } from "@/lib/medscheck/template-fields"
import { GLOBAL_BOUND, LEFT_EMPTY } from "@/lib/medscheck/field-maps"
import { everythingFilledMedsCheckData, parseDataXml } from "@/lib/medscheck/fixtures"
import type { MedsCheckData, MedsCheckFlag } from "@/types"

function template(form: MedsCheckFormId): Uint8Array {
  return new Uint8Array(readFileSync(`public/medscheck/${form}.pdf`))
}

/** Every path any builder can emit, unioned over the data shapes that switch fields on and off. */
function writtenPaths(form: MedsCheckFormId): Set<string> {
  const paths = new Set<string>()
  const toPaths = (el: Element, prefix: string) => {
    for (const child of Array.from(el.children)) {
      const path = prefix ? `${prefix}.${child.tagName}` : child.tagName
      paths.add(path)
      toPaths(child, path)
    }
  }
  for (const data of dataVariants()) {
    toPaths(parseDataXml(buildDatasets(form, data)).documentElement.querySelector("form1")!, "")
  }
  return paths
}

function dataVariants(): MedsCheckData[] {
  const allYes = everythingFilledMedsCheckData()
  // A second all-yes shape with "no known allergies" ticked instead of allergy text.
  allYes.noKnownAllergies = true
  const allNo = everythingFilledMedsCheckData()
  const flip = (f: MedsCheckFlag): MedsCheckFlag => ({ ...f, answer: "no" })
  allNo.lifestyle = {
    ...allNo.lifestyle,
    tobacco: flip(allNo.lifestyle.tobacco),
    recreationalDrugs: flip(allNo.lifestyle.recreationalDrugs),
    alcohol: flip(allNo.lifestyle.alcohol),
    exercise: flip(allNo.lifestyle.exercise),
    other: flip(allNo.lifestyle.other),
  }
  const allPrescription = everythingFilledMedsCheckData()
  allPrescription.medications = allPrescription.medications.map((m) => ({ ...m, type: "rx" }))
  return [allYes, allNo, allPrescription]
}

describe("field maps against the real ministry templates", () => {
  it.each(MEDSCHECK_FORM_IDS)("%s: every fillable field is written or deliberately left empty", async (form) => {
    const fields = listDataFields(await readTemplatePacket(template(form), "template"))
    const written = writtenPaths(form)
    const leftEmpty = new Set(LEFT_EMPTY[form].map((e) => e.path))
    const bareNameOk = new Set((GLOBAL_BOUND[form] ?? []).filter((g) => written.has(g.writtenAs)).map((g) => g.path))
    const missing = fields.filter((f) => !written.has(f.path) && !leftEmpty.has(f.path) && !bareNameOk.has(f.path)).map((f) => f.path)
    expect(missing).toEqual([])
  })

  it("names no left-empty path that the template does not have", async () => {
    for (const form of MEDSCHECK_FORM_IDS) {
      const paths = new Set(listDataFields(await readTemplatePacket(template(form), "template")).map((f) => f.path))
      expect(LEFT_EMPTY[form].filter((e) => !paths.has(e.path)).map((e) => e.path), form).toEqual([])
    }
  })

  it("lists the Worksheet's read-only data fields, so the Reader check knows what to look at", async () => {
    const readOnly = listDataFields(await readTemplatePacket(template("4967-47e"), "template"))
      .filter((f) => f.readOnly)
      .map((f) => f.path)
    expect(readOnly.length).toBeGreaterThan(20)
  })
})
