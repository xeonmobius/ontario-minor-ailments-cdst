import type { MedsCheckMedication } from "@/types"
import { newMedication } from "./defaults"

/**
 * Turns a medication profile pasted from the pharmacy system into rows.
 *
 * Every non-empty line becomes one row, and nothing is ever dropped: a
 * line that does not look like a medication stays as a row with its text
 * in the name, for the pharmacist to fix or delete. When a line has
 * tab-separated columns they fill name, strength, dosage form and
 * directions, in that order. The parser makes no clinical judgement.
 */
export function parseMedicationPaste(text: string): MedsCheckMedication[] {
  return text
    .split(/\r\n|\n|\r/)
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map((line) => {
      const [name = "", strength = "", dosageForm = "", directions = ""] = line.split("\t").map((cell) => cell.trim())
      return { ...newMedication(), name, strength, dosageForm, directions }
    })
}
