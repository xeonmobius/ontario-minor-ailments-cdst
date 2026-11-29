import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { MEDSCHECK_FORM_IDS, type MedsCheckFormId } from "@/lib/medscheck/fill"
import { buildDatasets } from "@/lib/medscheck/build-datasets"
import { STATIC_FIELDS } from "@/lib/medscheck/static-forms"
import { GLOBAL_BOUND, LEFT_EMPTY } from "@/lib/medscheck/field-maps"
import { everythingFilledMedsCheckData, parseDataXml } from "@/lib/medscheck/fixtures"
import type { MedsCheckData, MedsCheckFlag } from "@/types"

interface MinistryField {
  path: string
  kind: string
  caption: string
  readOnly: boolean
}

/**
 * The Ministry's own field lists, generated from its forms by
 * `scripts/medscheck-reference-fields.py`. The Ministry's files are
 * encrypted and the app's PDF library cannot open them, so the app is
 * checked against this list.
 */
const MINISTRY: Record<MedsCheckFormId, { fields: MinistryField[] }> = JSON.parse(
  readFileSync("docs/reference/medscheck-ministry-forms/fields.json", "utf8"),
)

/** Forms filled as static artwork, with boxes defined in the app. */
const isStatic = (form: MedsCheckFormId) => form === "4975-47e" || form === "4976-47e"

/** Every path a form's data builder can emit, over the data shapes that switch fields on and off. */
function builderPaths(form: MedsCheckFormId): Set<string> {
  const paths = new Set<string>()
  const walk = (el: Element, prefix: string) => {
    for (const child of Array.from(el.children)) {
      const path = prefix ? `${prefix}.${child.tagName}` : child.tagName
      paths.add(path)
      walk(child, path)
    }
  }
  for (const data of dataShapes()) walk(parseDataXml(buildDatasets(form, data)).documentElement.querySelector("form1")!, "")
  return paths
}

function dataShapes(): MedsCheckData[] {
  const tick = (f: MedsCheckFlag): MedsCheckFlag => ({ ...f, answer: "yes", detail: `Detail for ${f.key}` })
  const untick = (f: MedsCheckFlag): MedsCheckFlag => ({ ...f, answer: "no", detail: "" })
  const everyBoxTicked = everythingFilledMedsCheckData()
  everyBoxTicked.noKnownAllergies = true
  everyBoxTicked.lifestyle = {
    ...everyBoxTicked.lifestyle,
    tobacco: tick(everyBoxTicked.lifestyle.tobacco),
    recreationalDrugs: tick(everyBoxTicked.lifestyle.recreationalDrugs),
    alcohol: tick(everyBoxTicked.lifestyle.alcohol),
    exercise: tick(everyBoxTicked.lifestyle.exercise),
    other: tick(everyBoxTicked.lifestyle.other),
  }
  everyBoxTicked.characteristics = everyBoxTicked.characteristics.map(tick)
  everyBoxTicked.sources = everyBoxTicked.sources.map(tick)
  everyBoxTicked.checklist = everyBoxTicked.checklist.map(tick)
  const everyBoxUnticked = everythingFilledMedsCheckData()
  everyBoxUnticked.lifestyle = {
    ...everyBoxUnticked.lifestyle,
    tobacco: untick(everyBoxUnticked.lifestyle.tobacco),
    recreationalDrugs: untick(everyBoxUnticked.lifestyle.recreationalDrugs),
    alcohol: untick(everyBoxUnticked.lifestyle.alcohol),
    exercise: untick(everyBoxUnticked.lifestyle.exercise),
    other: untick(everyBoxUnticked.lifestyle.other),
  }
  const allPrescription = everythingFilledMedsCheckData()
  allPrescription.medications = allPrescription.medications.map((m) => ({ ...m, type: "rx" as const }))
  return [everyBoxTicked, everyBoxUnticked, allPrescription]
}

describe("field coverage against the ministry forms", () => {
  it.each(MEDSCHECK_FORM_IDS)("%s: every ministry field is filled by the app or deliberately left for the pharmacist", (form) => {
    const ministry = MINISTRY[form].fields.map((f) => f.path)
    const written = isStatic(form) ? new Set((STATIC_FIELDS[form] ?? []).map((f) => f.name)) : builderPaths(form)
    const boundByBareName = new Set(
      (GLOBAL_BOUND[form] ?? []).filter((g) => written.has(g.writtenAs)).map((g) => g.path),
    )
    const leftForPharmacist = new Set(LEFT_EMPTY[form].map((e) => e.path))
    const uncovered = ministry.filter((path) => !written.has(path) && !boundByBareName.has(path) && !leftForPharmacist.has(path))
    expect(uncovered).toEqual([])
  })

  it("names no left-for-pharmacist field that the ministry form does not have", () => {
    for (const form of MEDSCHECK_FORM_IDS) {
      const ministry = new Set(MINISTRY[form].fields.map((f) => f.path))
      expect(LEFT_EMPTY[form].filter((e) => !ministry.has(e.path)).map((e) => e.path), form).toEqual([])
    }
  })

  it("gives every left-for-pharmacist field a reason", () => {
    for (const form of MEDSCHECK_FORM_IDS) {
      expect(LEFT_EMPTY[form].filter((e) => e.reason.trim().length < 12).map((e) => e.path), form).toEqual([])
    }
  })

  it("only the Acknowledgement and the Notification are filled as static artwork", () => {
    expect(Object.keys(STATIC_FIELDS).sort()).toEqual(["4975-47e", "4976-47e"])
  })

  it("lists the Worksheet's read-only detail boxes, which are the ones the Reader check must look at", () => {
    const readOnly = MINISTRY["4967-47e"].fields.filter((f) => f.readOnly).map((f) => f.path)
    expect(readOnly.length).toBeGreaterThan(20)
  })
})
