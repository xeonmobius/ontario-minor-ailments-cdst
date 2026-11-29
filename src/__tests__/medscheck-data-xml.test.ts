import { describe, expect, it } from "vitest"
import { escapeXml, toDataXml } from "@/lib/medscheck/data-xml"
import { createEmptyMedsCheck, newMedication } from "@/lib/medscheck/defaults"

describe("escapeXml", () => {
  it("escapes every character that can break XML", () => {
    expect(escapeXml(`a & b <c> "d" 'e'`)).toBe(`a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos;`)
  })
})

describe("toDataXml", () => {
  it("emits no XML declaration and parses back without a script element", () => {
    const xml = toDataXml({ form1: { name: `<script>alert(1)</script>` } })
    expect(xml.startsWith("<?xml")).toBe(false)
    const doc = new DOMParser().parseFromString(xml, "application/xml")
    expect(doc.querySelector("parsererror")).toBeNull()
    expect(doc.querySelector("script")).toBeNull()
  })

  it("omits empty, null and undefined values and keeps 0 and repeated elements", () => {
    const xml = toDataXml({ a: "", b: null, c: undefined, d: "0", e: ["x", "y"] })
    expect(xml).not.toMatch(/<a>|<b>|<c>|undefined|null/)
    expect(xml).toContain("<d>0</d><e>x</e><e>y</e>")
  })
})

describe("createEmptyMedsCheck", () => {
  it("starts every clinical checkbox unticked and prefills only pharmacy, pharmacist and date", () => {
    const data = createEmptyMedsCheck({
      pharmacistName: "Jane Doe",
      pharmacistLicense: "12345",
      pharmacy: null,
      today: "2026-11-28",
    })
    expect(data.characteristics.map((c) => c.answer).every((a) => a === null)).toBe(true)
    expect(data.characteristics).toHaveLength(18)
    expect(data.medications).toEqual([])
    expect(data.allergies).toBe("")
    expect(data.noKnownAllergies).toBe(false)
    expect(data.pharmacistName).toBe("Jane Doe")
    expect(data.pharmacistLicense).toBe("12345")
    expect(data.reviewDate).toBe("2026-11-28")
    expect(newMedication().name).toBe("")
  })
})
