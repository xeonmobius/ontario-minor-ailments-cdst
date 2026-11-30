"use client"

import { useState } from "react"
import { CircleAlert } from "lucide-react"
import type { AdaptationData } from "@/types"
import { validateAdaptation } from "@/lib/adaptation/validate"
import { recordAdaptationPerformed } from "@/lib/adaptation-actions"
import { downloadPdf } from "@/lib/pdf-helpers"
import { AdaptationPrescriptionPdf } from "./adaptation-prescription-pdf"
import { AdaptationNotificationPdf } from "./adaptation-notification-pdf"
import { sha256Hex } from "@/lib/fingerprint"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Field, Section, selectClass } from "./fields"

/**
 * Notify and generate: the prescriber notification details, the
 * patient-advised confirmation, then both documents download. Only the
 * signing record and the file fingerprint leave the browser — no patient
 * data, ever.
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
  const issues = validateAdaptation(data)
  const setNotification = (patch: Partial<AdaptationData["notification"]>) =>
    onChange({ ...data, notification: { ...data.notification, ...patch } })

  const onDownload = async () => {
    setBusy(true)
    setFailed(false)
    setAudit(null)
    try {
      await downloadPdf(<AdaptationPrescriptionPdf data={data} />, "adaptation-prescription.pdf")
      const notificationBytes = await downloadPdf(
        <AdaptationNotificationPdf data={data} />,
        "adaptation-prescriber-notification.pdf",
      )
      const recorded = await recordAdaptationPerformed({
        serviceType: data.decision.serviceType,
        prescriberNotified: true,
        notificationFingerprint: await sha256Hex(notificationBytes),
      })
      onFingerprint(await sha256Hex(notificationBytes))
      setAudit(recorded.ok ? "recorded" : "failed")
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Section title="Notify the prescriber">
        <p className="text-sm text-muted-foreground">
          OCP requires notifying the original prescriber within a reasonable time — always for a renewal, and for an
          adaptation that is clinically significant or needed for the patient&apos;s care. The primary care provider is
          notified too when different.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id="ntf-presc-name" label="Prescriber to notify" value={data.notification.prescriberName} onChange={(v) => setNotification({ prescriberName: v })} />
          <Field id="ntf-presc-contact" label="Prescriber phone or fax" value={data.notification.prescriberContact} onChange={(v) => setNotification({ prescriberContact: v })} />
          <Field id="ntf-pcp-name" label="Primary care provider" optional value={data.notification.pcpName} onChange={(v) => setNotification({ pcpName: v })} />
          <Field id="ntf-pcp-contact" label="Primary care provider contact" optional value={data.notification.pcpContact} onChange={(v) => setNotification({ pcpContact: v })} />
        </div>
        <div className="grid gap-1">
          <label className="text-sm leading-none font-medium select-none" htmlFor="ntf-method">
            How this notification is delivered
          </label>
          <select
            id="ntf-method"
            className={selectClass}
            value={data.notification.method}
            onChange={(e) => setNotification({ method: e.target.value as AdaptationData["notification"]["method"] })}
          >
            <option value="fax">Fax</option>
            <option value="hand">Given to the patient to deliver</option>
            <option value="other">Other</option>
          </select>
        </div>
      </Section>

      <div className="flex items-start gap-2 rounded-lg border p-3">
        <Checkbox
          id="ntf-advised"
          checked={data.notification.patientAdvised}
          onCheckedChange={(c) => setNotification({ patientAdvised: c === true })}
        />
        <Label htmlFor="ntf-advised" className="font-normal leading-snug">
          I advised the patient that they are entitled to this prescription and may take it to any pharmacy of their
          choice, explained the rationale for my decision, and reviewed the follow-up and monitoring plan
        </Label>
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

      {failed ? (
        <Alert variant="destructive" role="alert">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>The documents could not be generated</AlertTitle>
          <AlertDescription>Nothing was downloaded. Try again.</AlertDescription>
        </Alert>
      ) : null}
      {audit === "recorded" ? <p className="text-sm">Recorded in the audit log.</p> : null}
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
        <Button type="button" onClick={onDownload} disabled={busy || issues.length > 0}>
          {busy ? "Preparing documents…" : "Download both documents"}
        </Button>
      </div>
    </div>
  )
}
