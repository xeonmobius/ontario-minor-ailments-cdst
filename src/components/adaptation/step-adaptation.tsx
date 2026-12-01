"use client"

import type { AdaptationData, AdaptationChangeElement } from "@/types"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Field, Section, TextArea } from "./fields"

const ELEMENT_LABELS: Record<AdaptationChangeElement, string> = {
  dose: "Dose",
  dosageForm: "Dosage form",
  regimen: "Regimen (frequency)",
  route: "Route",
}

export function StepAdaptation({ data, onChange }: { data: AdaptationData; onChange: (next: AdaptationData) => void }) {
  const setDecision = (patch: Partial<AdaptationData["decision"]>) =>
    onChange({ ...data, decision: { ...data.decision, ...patch } })
  const cs = data.original.isControlledSubstance

  const updateChange = (element: AdaptationChangeElement, to: string) =>
    setDecision({
      ...data.decision,
      changes: data.decision.changes.map((c) => (c.element === element ? { ...c, to } : c)),
    })

  return (
    <div className="flex flex-col gap-6">
      <Section title="What changes">
        <p className="text-sm text-muted-foreground">
          The drug itself cannot change — therapeutic substitution is outside an Ontario pharmacist&apos;s scope.
          {cs ? " The route of a controlled substance cannot be changed." : ""}
        </p>
        <ul className="flex flex-col gap-3">
          {data.decision.changes.map((c) => (
            <li key={c.element} className="grid grid-cols-1 gap-3 rounded-lg border p-3 sm:grid-cols-2">
              <Field
                id={`change-${c.element}-from`}
                label={`Original ${ELEMENT_LABELS[c.element].toLowerCase()}`}
                value={c.from}
                onChange={(v) =>
                  setDecision({
                    ...data.decision,
                    changes: data.decision.changes.map((row) => (row.element === c.element ? { ...row, from: v } : row)),
                  })
                }
              />
              <Field
                id={`change-${c.element}-to`}
                label={`New ${ELEMENT_LABELS[c.element].toLowerCase()}`}
                value={c.to}
                disabled={cs && c.element === "route"}
                onChange={(v) => updateChange(c.element, v)}
              />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Rationale and monitoring">
        <TextArea id="dec-directions" label="New directions for use" value={data.decision.newDirections} onChange={(v) => setDecision({ newDirections: v })} />
        <TextArea id="dec-rationale" label="Rationale for the change (assessment, guidelines consulted)" value={data.decision.changeRationale} onChange={(v) => setDecision({ changeRationale: v })} />
        <TextArea id="dec-guidelines" label="Guidelines consulted" optional value={data.decision.guidelinesConsulted} onChange={(v) => setDecision({ guidelinesConsulted: v })} />
        <TextArea id="dec-labs" label="Labs or tests considered" optional value={data.decision.labsConsidered} onChange={(v) => setDecision({ labsConsidered: v })} />
        <TextArea id="dec-monitoring" label="Follow-up and monitoring plan" value={data.decision.monitoringPlan} onChange={(v) => setDecision({ monitoringPlan: v })} />
      </Section>

      <div className="flex items-start gap-2 rounded-lg border p-3">
        <Checkbox
          id="dec-consent"
          checked={data.decision.consentConfirmed}
          onCheckedChange={(c) => setDecision({ consentConfirmed: c === true })}
        />
        <Label htmlFor="dec-consent" className="font-normal leading-snug">
          The patient&apos;s (or agent&apos;s) informed consent to this adaptation has been obtained
        </Label>
      </div>
    </div>
  )
}
