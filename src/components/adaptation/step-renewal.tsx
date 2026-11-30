"use client"

import type { AdaptationData } from "@/types"
import { renewalDaysSupplyError, renewalQuantityWarning } from "@/lib/adaptation/rules"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { TriangleAlert } from "lucide-react"
import { Field, Section, TextArea } from "./fields"

export function StepRenewal({ data, onChange }: { data: AdaptationData; onChange: (next: AdaptationData) => void }) {
  const setDecision = (patch: Partial<AdaptationData["decision"]>) =>
    onChange({ ...data, decision: { ...data.decision, ...patch } })
  const originalTotal = data.original.originalQuantity + data.original.refills
  const daysError = data.decision.daysSupply !== null ? renewalDaysSupplyError(data.decision.daysSupply) : null
  const quantityWarning =
    data.decision.quantity !== null ? renewalQuantityWarning(data.decision.quantity, originalTotal) : null

  return (
    <div className="flex flex-col gap-6">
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
            label="Refills to authorize"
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

      <Section title="Continuity rationale">
        <TextArea
          id="dec-continuity"
          label="Why continuing therapy without a new prescriber assessment is safe"
          value={data.decision.continuityRationale}
          onChange={(v) => setDecision({ continuityRationale: v })}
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
        <TextArea
          id="dec-monitoring"
          label="Follow-up and monitoring plan"
          value={data.decision.monitoringPlan}
          onChange={(v) => setDecision({ monitoringPlan: v })}
        />
      </Section>

      <div className="flex items-start gap-2 rounded-lg border p-3">
        <Checkbox
          id="dec-consent"
          checked={data.decision.consentConfirmed}
          onCheckedChange={(c) => setDecision({ consentConfirmed: c === true })}
        />
        <Label htmlFor="dec-consent" className="font-normal leading-snug">
          The patient&apos;s (or agent&apos;s) informed consent to this renewal has been obtained
        </Label>
      </div>
    </div>
  )
}
