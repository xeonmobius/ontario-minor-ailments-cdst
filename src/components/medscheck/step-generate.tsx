"use client"

import { useState } from "react"
import { CircleAlert } from "lucide-react"
import type { MedsCheckData } from "@/types"
import { MEDSCHECK_FORM_IDS, downloadFilledForm, loadTemplate } from "@/lib/medscheck/fill"
import { fillMinistryForm, WorksheetNotReadyError } from "@/lib/medscheck/generate"
import { validateMedsCheck } from "@/lib/medscheck/validate"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

/** Why the last download attempt produced nothing. */
type Failure = "not-ready" | "load"

/**
 * Loads all four ministry forms before writing anything, so a failed
 * download never leaves the pharmacist with some forms filled and others not.
 */
async function generateForms(data: MedsCheckData): Promise<"not-ready" | "done"> {
  const templates = await Promise.all(MEDSCHECK_FORM_IDS.map(loadTemplate))
  let notReady = false
  for (const [index, form] of MEDSCHECK_FORM_IDS.entries()) {
    try {
      downloadFilledForm(await fillMinistryForm(form, templates[index], data), form)
    } catch (error) {
      if (!(error instanceof WorksheetNotReadyError)) throw error
      notReady = true
    }
  }
  return notReady ? "not-ready" : "done"
}

export function StepGenerate({ data }: { data: MedsCheckData }) {
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [done, setDone] = useState(false)
  const issues = validateMedsCheck(data)

  const onDownload = async () => {
    setBusy(true)
    setFailure(null)
    setDone(false)
    try {
      const result = await generateForms(data)
      setFailure(result === "not-ready" ? "not-ready" : null)
      setDone(result === "done")
    } catch {
      // The error carries no patient data; nothing about it is logged.
      setFailure("load")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold">Download the ministry forms</h2>
        <p className="text-sm text-muted-foreground">
          Four files download in this order: Acknowledgement, Pharmacist&apos;s Worksheet, Personal Medication Record, and the
          notification to the prescriber.
        </p>
      </section>

      <div role="note" className="flex items-start gap-2 rounded-lg border bg-card px-2.5 py-2 text-sm">
        <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div className="flex flex-col gap-0.5">
          <span className="font-medium">The Personal Medication Record opens only in Adobe Reader or Acrobat</span>
          <span className="text-muted-foreground">
            The Acknowledgement, Worksheet and Notification open in any PDF viewer. Mac Preview, phones and most fax
            portals show only a &quot;requires Adobe Reader&quot; page for the Record, so open it in Reader, check it, sign
            it, then print or save it from Reader before filing or faxing.
          </span>
        </div>
      </div>

      {issues.length > 0 ? (
        <section aria-label="Missing information" role="region" aria-live="polite" className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">Missing information</h3>
          <ul className="list-disc pl-5 text-sm text-muted-foreground">
            {issues.map((issue) => (
              <li key={issue.field}>{issue.message}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {failure === "not-ready" ? (
        <Alert variant="destructive" role="alert">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>The Pharmacist&apos;s Worksheet could not be generated</AlertTitle>
          <AlertDescription>
            The other three forms downloaded, but the Worksheet was not. This feature is not ready for use with a patient.
          </AlertDescription>
        </Alert>
      ) : null}

      {failure === "load" ? (
        <Alert variant="destructive" role="alert">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>The ministry forms could not be loaded</AlertTitle>
          <AlertDescription>Nothing was downloaded. Check your connection and try again.</AlertDescription>
        </Alert>
      ) : null}

      {done ? <p className="text-sm">All four forms downloaded.</p> : null}

      <div>
        <Button type="button" onClick={onDownload} disabled={busy || issues.length > 0}>
          {busy ? "Preparing forms…" : "Download forms"}
        </Button>
      </div>
    </div>
  )
}
