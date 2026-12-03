"use client"

import { useState } from "react"
import { CircleAlert } from "lucide-react"
import type { AdaptationData } from "@/types"
import { validateAdaptation } from "@/lib/adaptation/validate"
import { recordAdaptationPerformed } from "@/lib/adaptation-actions"
import { downloadPdf } from "@/lib/pdf-helpers"
import { sha256Hex } from "@/lib/fingerprint"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Field, selectClass } from "./fields"

const METHOD_LABELS: Record<AdaptationData["notification"]["method"], string> = {
  fax: "Fax",
  hand: "Given to patient",
  other: "Other",
}

/**
 * Compact prescriber notification + download block embedded at the bottom of
 * Step 2. Prescriber name & contact auto-fill from Step 1 so the pharmacist
 * never types them twice.
 */
export function StepNotify({
  data,
  onChange,
  fingerprint,
  onFingerprint,
}: {
  data: AdaptationData
  onChange: (next: AdaptationData) => void
  fingerprint: string | null
  onFingerprint: (value: string | null) => void
}) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [audit, setAudit] = useState<"pending" | "recorded" | "failed" | null>(null)
  const [editingNotify, setEditingNotify] = useState(false)
  const issues = validateAdaptation(data)
  const setNotification = (patch: Partial<AdaptationData["notification"]>) =>
    onChange({ ...data, notification: { ...data.notification, ...patch } })

  const onDownload = async () => {
    setBusy(true)
    setFailed(false)
    setAudit(null)
    try {
      const [{ AdaptationPrescriptionPdf }, { AdaptationNotificationPdf }] = await Promise.all([
        import("./adaptation-prescription-pdf"),
        import("./adaptation-notification-pdf"),
      ])
      await downloadPdf(<AdaptationPrescriptionPdf data={data} />, "adaptation-prescription.pdf")
      const notificationBytes = await downloadPdf(
        <AdaptationNotificationPdf data={data} />,
        "adaptation-prescriber-notification.pdf",
      )
      const hash = await sha256Hex(notificationBytes)
      const recorded = await recordAdaptationPerformed({
        serviceType: data.decision.serviceType,
        prescriberNotified: true,
        notificationFingerprint: hash,
      })
      onFingerprint(hash)
      setAudit(recorded.ok ? "recorded" : "failed")
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 border-t pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-3.5 py-2.5 text-sm">
        <div>
          <span className="text-muted-foreground">Notifying: </span>
          <span className="font-medium text-foreground">
            {data.notification.prescriberName || "Original prescriber"}
          </span>
          {data.notification.prescriberContact ? (
            <span className="text-muted-foreground">
              {" "}
              ({data.notification.prescriberContact})
            </span>
          ) : null}
          <span className="text-muted-foreground">
            {" "}
            · {METHOD_LABELS[data.notification.method]}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setEditingNotify((v) => !v)}
          className="text-xs font-medium text-primary underline underline-offset-4"
        >
          {editingNotify ? "Done" : "Edit notification"}
        </button>
      </div>

      {editingNotify ? (
        <div className="grid grid-cols-1 gap-3 rounded-lg border p-3 sm:grid-cols-2">
          <Field
            id="ntf-presc-name"
            label="Prescriber to notify"
            value={data.notification.prescriberName}
            onChange={(v) => setNotification({ prescriberName: v })}
          />
          <Field
            id="ntf-presc-contact"
            label="Prescriber phone or fax"
            value={data.notification.prescriberContact}
            onChange={(v) => setNotification({ prescriberContact: v })}
          />
          <Field
            id="ntf-pcp-name"
            label="Primary care provider"
            optional
            value={data.notification.pcpName}
            onChange={(v) => setNotification({ pcpName: v })}
          />
          <Field
            id="ntf-pcp-contact"
            label="Primary care provider contact"
            optional
            value={data.notification.pcpContact}
            onChange={(v) => setNotification({ pcpContact: v })}
          />
          <div className="grid gap-1 sm:col-span-2">
            <label className="text-sm leading-none font-medium select-none" htmlFor="ntf-method">
              Delivery method
            </label>
            <select
              id="ntf-method"
              className={selectClass}
              value={data.notification.method}
              onChange={(e) =>
                setNotification({
                  method: e.target.value as AdaptationData["notification"]["method"],
                })
              }
            >
              <option value="fax">Fax</option>
              <option value="hand">Given to the patient to deliver</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>
      ) : null}

      <div className="flex items-start gap-2 rounded-lg border p-3">
        <Checkbox
          id="ntf-advised"
          checked={data.notification.patientAdvised}
          onCheckedChange={(c) => setNotification({ patientAdvised: c === true })}
        />
        <Label htmlFor="ntf-advised" className="font-normal leading-snug">
          Advised patient they may take this prescription to any pharmacy, and reviewed rationale and follow-up
        </Label>
      </div>

      {issues.length > 0 ? (
        <section aria-label="Missing information" role="region" aria-live="polite" className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Required before downloading
          </h3>
          <ul className="list-disc pl-5 text-sm text-muted-foreground">
            {issues.map((issue) => (
              <li key={issue.field}>{issue.message}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {failed ? (
        <Alert variant="destructive" role="alert">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>The documents could not be generated</AlertTitle>
          <AlertDescription>Nothing was downloaded. Try again.</AlertDescription>
        </Alert>
      ) : null}
      {audit === "recorded" ? <p className="text-sm text-primary">Recorded in the audit log.</p> : null}
      {audit === "failed" ? (
        <p role="alert" className="text-sm text-destructive">
          The signing could not be recorded in the audit log. Keep the printed and signed forms for your records.
        </p>
      ) : null}
      {fingerprint ? (
        <p className="text-xs text-muted-foreground">
          Notification fingerprint
          <code className="mt-0.5 block break-all font-mono text-[11px] text-foreground">{fingerprint}</code>
        </p>
      ) : null}

      <div>
        <Button type="button" size="lg" className="h-11" onClick={onDownload} disabled={busy || issues.length > 0}>
          {busy ? "Preparing documents…" : "Download both documents"}
        </Button>
      </div>
    </div>
  )
}
