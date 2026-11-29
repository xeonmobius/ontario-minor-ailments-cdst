import type { DataNode } from "./data-xml"

/**
 * The two single-page ministry forms (Acknowledgement, Notification) ship
 * as static artwork: a straight print of the Ministry's own form, unlocked.
 * The boxes are added when the form is filled, at the positions below.
 *
 * Each box is named by the Ministry field path it fills, so the same data
 * that feeds the ministry's dynamic forms feeds these.
 *
 * Every value area comes from the Ministry's template (field height, label
 * height, margins) placed on the Ministry's printed lines, which were
 * measured on the artwork.
 */
export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export type StaticField =
  | { name: string; kind: "text"; rect: Rect; multiline?: boolean }
  | { name: string; kind: "checkbox"; rect: Rect }
  | { name: string; kind: "signature"; rect: Rect }
  | { name: string; kind: "radio"; options: { value: string; rect: Rect }[] }

/**
 * An entry field on the Ministry form: its value sits in the strip above
 * the printed line, under the small label. From the Ministry template:
 * the field is 28.8 pt tall, the label takes the top 10.1 pt, and the value
 * is vertically centred in the rest with a 1 mm bottom margin.
 * `lineX0`/`lineX1` are where the Ministry's printed line starts and ends
 * and `lineY` its distance from the top of the page.
 */
const entry = (name: string, lineX0: number, lineX1: number, lineY: number): StaticField => ({
  name,
  kind: "text",
  rect: valueArea(lineX0, lineX1, lineY, 28.8, 10.1),
})

/** The strip a value occupies inside a Ministry field of `fieldHeight` with `labelHeight` of label above it. */
const valueArea = (lineX0: number, lineX1: number, lineY: number, fieldHeight: number, labelHeight: number): Rect => {
  const topInset = 1.4
  const bottomInset = 2.8
  const leftInset = 2.8
  // pdf-lib pads a field by 2 pt on each side, so the box is widened by that much.
  return {
    x: lineX0 + leftInset - 2,
    y: 792 - lineY + bottomInset,
    width: lineX1 - lineX0 - leftInset + 2,
    height: fieldHeight - labelHeight - topInset - bottomInset,
  }
}

const check = (name: string, x: number, yFromTop: number): StaticField => ({
  name,
  kind: "checkbox",
  rect: { x, y: 792 - yFromTop - 9, width: 9, height: 9 },
})

const ACKNOWLEDGEMENT: StaticField[] = [
  entry("page1.patientInformation.lastName", 18, 306, 179),
  entry("page1.patientInformation.firstName", 306, 594, 179),
  entry("page1.patientInformation.address.unitNo", 18, 108, 209),
  entry("page1.patientInformation.address.streetNo", 108, 198, 209),
  entry("page1.patientInformation.address.streetName", 198, 504, 209),
  entry("page1.patientInformation.address.poBox", 504, 594, 209),
  entry("page1.patientInformation.address.city", 18, 306, 237),
  entry("page1.patientInformation.address.province", 306, 504, 237),
  entry("page1.patientInformation.address.postalCode", 504, 594, 237),
  entry("page1.patientInformation.address.telephoneNo", 18, 162, 266),
  entry("page1.patientInformation.address.email", 162, 594, 266),
  entry("page1.pharmacyInformation.pharmacyName", 18, 594, 311),
  entry("page1.pharmacyInformation.address.unitNo", 18, 108, 340),
  entry("page1.pharmacyInformation.address.streetNo", 108, 198, 340),
  entry("page1.pharmacyInformation.address.streetName", 198, 504, 340),
  entry("page1.pharmacyInformation.address.poBox", 504, 594, 340),
  entry("page1.pharmacyInformation.address.city", 18, 306, 369),
  entry("page1.pharmacyInformation.address.province", 306, 504, 369),
  entry("page1.pharmacyInformation.address.postalCode", 504, 594, 369),
  entry("page1.pharmacyInformation.address.telephoneNo", 18, 162, 398),
  entry("page1.pharmacyInformation.address.faxNumber", 162, 306, 398),
  entry("page1.pharmacyInformation.address.email", 306, 594, 398),
  check("page1.services.service.medsCheckAnnual", 21.3, 437.8),
  check("page1.services.service.medsCheckFollowUp", 129.3, 437.8),
  check("page1.services.service.medsCheckDiabetesAnnual", 248.1, 437.8),
  check("page1.services.service.medsCheckDiabetes", 406.5, 437.8),
  check("page1.services.service.medsCheckAtHome", 21.3, 459.4),
  // The signature box: the cell above the line, under its small label.
  { name: "page1.signature.patientsSignature", kind: "signature", rect: { x: 18, y: 792 - 724, width: 450, height: 17.5 } },
  entry("page1.signature.Date", 468, 594, 724),
  entry("page1.signature.comments", 18, 594, 753),
]

/** The two statements are one choice: 1 = no follow-up issues, 2 = issues attached. */
const NOTIFICATION: StaticField[] = [
  // Here the label sits left of the field, so the value takes the full 18.7 pt strip above the line.
  entry("page1.address.to", 38, 303, 124),
  entry("page1.address.faxNumber", 367, 591, 124),
  entry("page1.address.telephoneNo", 106, 303, 149),
  entry("page1.address.pages", 342, 591, 149),
  // The Ministry prints no line under Email Address; the value area runs from after its label to the Date label.
  entry("page1.address.email", 87, 303, 175),
  entry("page1.address.dateOfMedsCheckReview", 392, 591, 175),
  entry("page1.address.patientsName", 123, 591, 201),
  entry("page1.address.patientsAddress", 123, 591, 220),
  entry("page1.address.patientTelephoneNo", 123, 591, 239),
  entry("page1.dateOfMedsCheckReview", 377, 463, 267),
  {
    name: "page1.medsCheckPro.inspectiongrp",
    kind: "radio",
    options: [
      { value: "1", rect: { x: 21.3, y: 792 - 425.1, width: 9, height: 9 } },
      { value: "2", rect: { x: 21.3, y: 792 - 458.7, width: 9, height: 9 } },
    ],
  },
  // A bordered box with its label inside the top of it.
  { name: "page1.issues.issues", kind: "text", multiline: true, rect: { x: 20.8, y: 242.1 + 2.8, width: 570.4, height: 55.7 - 10.1 - 1.4 - 2.8 } },
  { name: "page1.issues.pharmacistFullName", kind: "text", rect: { x: 20.8, y: 206.1 + 2.8, width: 282.4, height: 14.5 } },
]

export const STATIC_FIELDS: Partial<Record<"4975-47e" | "4976-47e", StaticField[]>> = {
  "4975-47e": ACKNOWLEDGEMENT,
  "4976-47e": NOTIFICATION,
}

/** A date in the data model (`YYYY-MM-DD`) as the ministry form displays it. */
export function displayDate(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.replace(/-/g, "/") : value
}

/**
 * The form's data tree reduced to one value per ministry field path.
 * Empty values are dropped, so their boxes are never created.
 */
export function flattenFormValues(node: DataNode, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [name, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${name}` : name
    if (value === null || value === undefined || value === "") continue
    if (Array.isArray(value)) {
      if (value.length > 0 && typeof value[0] !== "object") out[path] = String(value[0])
      continue
    }
    if (typeof value === "object") Object.assign(out, flattenFormValues(value, path))
    else out[path] = String(value)
  }
  return out
}
