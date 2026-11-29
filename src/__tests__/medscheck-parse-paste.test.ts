import { describe, expect, it } from "vitest"
import { parseMedicationPaste } from "@/lib/medscheck/parse-medication-paste"

describe("parseMedicationPaste", () => {
  it("makes one row per non-empty line, with tab columns in name, strength, form, directions order", () => {
    expect(parseMedicationPaste("ATORVASTATIN 20MG\t20mg\ttablet\t1 tab nightly\n\nMETFORMIN 500MG\r\n")).toEqual([
      expect.objectContaining({ name: "ATORVASTATIN 20MG", strength: "20mg", dosageForm: "tablet", directions: "1 tab nightly" }),
      expect.objectContaining({ name: "METFORMIN 500MG", strength: "", dosageForm: "", directions: "" }),
    ])
  })

  it("never drops a line and never produces an empty-name row", () => {
    const rows = parseMedicationPaste("   \n\t\t\n\n??? <weird> & line\t\t\n")
    expect(rows).toHaveLength(1)
    expect(rows[0].name).toBe("??? <weird> & line")
  })

  it("returns no rows for blank input", () => {
    expect(parseMedicationPaste("")).toEqual([])
  })

  it("gives every row its own id and no clinical judgement", () => {
    const rows = parseMedicationPaste("A\nB")
    expect(new Set(rows.map((r) => r.id)).size).toBe(2)
    expect(rows[0]).toMatchObject({ type: null, adherenceIssue: null, indication: "" })
  })
})
