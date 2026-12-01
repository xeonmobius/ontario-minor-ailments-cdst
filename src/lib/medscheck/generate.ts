import type { MedsCheckData } from "@/types"
import { buildDatasets, buildDatasetsNode } from "./build-datasets"
import { fillTemplate, type MedsCheckFormId } from "./fill"
import { fillStaticForm } from "./fill-static"
import { flattenFormValues } from "./static-forms"

/**
 * Thrown for a ministry form this app cannot generate yet. The Worksheet
 * ships as static artwork and needs its repeating rows built at download
 * time before it can be filled.
 */
export class WorksheetNotReadyError extends Error {
  constructor() {
    super("The Pharmacist's Worksheet cannot be generated yet")
    this.name = "WorksheetNotReadyError"
  }
}

/**
 * Fills one ministry form from the review data. Each form is filled the
 * way its file allows:
 * - Acknowledgement and Notification are static artwork (a straight print of
 *   the ministry form, unlocked); their boxes are created as they are filled.
 * - The Personal Medication Record is the Ministry's own dynamic file, which
 *   takes its values through the data section inside the PDF.
 */
export async function fillMinistryForm(form: MedsCheckFormId, template: Uint8Array, data: MedsCheckData): Promise<Uint8Array> {
  switch (form) {
    case "4975-47e":
    case "4976-47e":
      return fillStaticForm(template, form, flattenFormValues(buildDatasetsNode(form, data)))
    case "4968-47e":
      return fillTemplate(template, buildDatasets(form, data))
    default:
      throw new WorksheetNotReadyError()
  }
}
