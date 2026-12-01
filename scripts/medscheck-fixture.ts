/**
 * Writes the four MedsCheck forms filled with fake data, for the Adobe
 * Reader check in the plan's Task 5. Dynamic Adobe forms cannot be rendered
 * on the development machine, so a person opens the output in Reader.
 *
 * Run from cdst-app/:  npm run medscheck:fixture
 * Output goes to .medscheck-fixture/ (git-ignored). Nothing written is a
 * real person.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { everythingFilledMedsCheckData } from "../src/lib/medscheck/fixtures"
import { MEDSCHECK_FILE_NAMES, MEDSCHECK_FORM_IDS } from "../src/lib/medscheck/fill"
import { fillMinistryForm, WorksheetNotReadyError } from "../src/lib/medscheck/generate"
const outDir = join(process.cwd(), ".medscheck-fixture")
mkdirSync(outDir, { recursive: true })

async function main() {
  const data = everythingFilledMedsCheckData()
  for (const form of MEDSCHECK_FORM_IDS) {
    const template = new Uint8Array(readFileSync(join(process.cwd(), "public/medscheck", `${form}.pdf`)))
    try {
      const filled = await fillMinistryForm(form, template, data)
      writeFileSync(join(outDir, MEDSCHECK_FILE_NAMES[form]), filled)
      console.log(`wrote   ${MEDSCHECK_FILE_NAMES[form]}`)
    } catch (error) {
      if (error instanceof WorksheetNotReadyError) {
        console.log(`PENDING ${MEDSCHECK_FILE_NAMES[form]} — its repeating rows cannot be generated yet`)
      } else {
        throw error
      }
    }
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
