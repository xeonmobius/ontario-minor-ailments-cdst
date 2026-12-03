"use client"

import type { AdaptationData } from "@/types"
import { renewalDaysSupplyError, renewalQuantityWarning } from "@/lib/adaptation/rules"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { TriangleAlert } from "lucide-react"
import { Field, Section, TextArea } from "./fields"

const RENEWAL_PRESETS = [
  "Stable chronic therapy; prescriber unavailable before next refill.",
  "Patient awaiting follow-up appointment with prescriber; therapy well tolerated.",
  "Continuity of care; no new symptoms or adverse effects reported.",
]

export function StepRenewal({
  data,
  onChange,
}: {
  data: AdaptationData
  onChange: (next: AdaptationData) => void
}) {
  const setDecision = (patch: Partial<AdaptationData["decision"]>) =>
    onChange({ ...data, decision: { ...data.decision, ...patch } })
  const originalTotal = data.original.originalQuantity + data.original.refills
  const daysError =
    data.decision.daysSupply !== null ? renewalDaysSupplyError(data.decision.daysSupply) : null
  const quantityWarning =
    data.decision.quantity !== null && originalTotal > 0
      ? renewalQuantityWarning(data.decision.quantity, originalTotal)
      : null

  return (
    <div className="flex flex-col gap-5">
      <Section title="Renewal quantity">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field
            id="dec-qty"
            label="Quantity to renew"
            type="number"
            value={data.decision.quantity === null ? "" : String(data.decision.quantity)}
            onChange={(v) => setDecision({ quantity: v === "" ? null : Number(v) })}
          />
          <Field
            id="dec-days"
            label="Days supply"
            type="number"
            value={data.decision.daysSupply === null ? "" : String(data.decision.daysSupply)}
            onChange={(v) => setDecision({ daysSupply: v === "" ? null : Number(v) })}
          />
          <Field
            id="dec-refills"
            label="Refills"
            optional
            type="number"
            value={data.decision.refills === null ? "" : String(data.decision.refills)}
            onChange={(v) => setDecision({ refills: v === "" ? null : Number(v) })}
          />
        </div>
        {quantityWarning ? (
          <Alert>
            <TriangleAlert aria-hidden="true" />
            <AlertDescription>{quantityWarning}</AlertDescription>
          </Alert>
        ) : null}
        {daysError ? (
          <Alert variant="destructive" role="alert">
            <TriangleAlert aria-hidden="true" />
            <AlertDescription>{daysError}</AlertDescription>
          </Alert>
        ) : null}
      </Section>

      <Section title="Rationale">
        <div className="flex flex-wrap gap-1.5">
          {RENEWAL_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setDecision({ continuityRationale: preset })}
              className="rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {preset}
            </button>
          ))}
        </div>
        <TextArea
          id="dec-continuity"
          label="Why continuing therapy is safe"
          value={data.decision.continuityRationale}
          onChange={(v) => setDecision({ continuityRationale: v })}
        />
      </Section>

      <details className="rounded-lg border border-border px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium text-muted-foreground select-none hover:text-foreground">
          Optional clinical notes (guidelines, labs, monitoring)
        </summary>
        <div className="mt-3 flex flex-col gap-3">
          <TextArea
            id="dec-monitoring"
            label="Follow-up and monitoring plan"
            optional
            value={data.decision.monitoringPlan}
            onChange={(v) => setDecision({ monitoringPlan: v })}
          />
          <TextArea
            id="dec-guidelines"
            label="Guidelines consulted"
            optional
            value={data.decision.guidelinesConsulted}
            onChange={(v) => setDecision({ guidelinesConsulted: v })}
          />
          <TextArea
            id="dec-labs"
            label="Labs or tests considered"
            optional
            value={data.decision.labsConsidered}
            onChange={(v) => setDecision({ labsConsidered: v })}
          />
        </div>
      </details>

      <div className="flex items-start gap-2 rounded-lg border p-3">
        <Checkbox
          id="dec-consent"
          checked={data.decision.consentConfirmed}
          onCheckedChange={(c) => setDecision({ consentConfirmed: c === true })}
        />
        <Label htmlFor="dec-consent" className="font-normal leading-snug">
          Patient&apos;s (or agent&apos;s) informed consent obtained
        </Label>
      </div>
    </div>
  )
}
