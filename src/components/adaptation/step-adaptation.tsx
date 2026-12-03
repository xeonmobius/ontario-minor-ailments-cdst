"use client"

import { useState } from "react"
import type { AdaptationData, AdaptationChangeElement } from "@/types"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { Field, Section, TextArea } from "./fields"

const ELEMENT_LABELS: Record<AdaptationChangeElement, string> = {
  dose: "Dose",
  dosageForm: "Dosage form",
  regimen: "Regimen",
  route: "Route",
}

const RATIONALE_PRESETS = [
  "Improved adherence and dosing convenience.",
  "Swallowing difficulty — changed to suitable dosage form.",
  "Drug shortage — equivalent dose/form to maintain therapy.",
  "Dose adjusted per clinical assessment.",
]

const MONITORING_PRESETS = [
  "Follow up with patient in 2 weeks for efficacy and tolerability.",
  "Monitor symptoms; contact pharmacy or prescriber if worsening.",
  "Advise patient to review at next prescriber appointment.",
]

export function StepAdaptation({
  data,
  onChange,
}: {
  data: AdaptationData
  onChange: (next: AdaptationData) => void
}) {
  const [selected, setSelected] = useState<AdaptationChangeElement[]>(() => {
    const filled = data.decision.changes
      .filter((c) => c.from.trim() !== "" || c.to.trim() !== "")
      .map((c) => c.element)
    return filled.length > 0 ? filled : ["dose"]
  })

  const setDecision = (patch: Partial<AdaptationData["decision"]>) =>
    onChange({ ...data, decision: { ...data.decision, ...patch } })
  const cs = data.original.isControlledSubstance

  const toggleElement = (el: AdaptationChangeElement) => {
    if (cs && el === "route") return
    setSelected((prev) => {
      if (prev.includes(el)) {
        if (prev.length === 1) return prev
        // Clear values when unselecting so stale entries don't print.
        setDecision({
          changes: data.decision.changes.map((c) =>
            c.element === el ? { ...c, from: "", to: "" } : c,
          ),
        })
        return prev.filter((item) => item !== el)
      }
      return [...prev, el]
    })
  }

  const updateChange = (element: AdaptationChangeElement, field: "from" | "to", val: string) =>
    setDecision({
      changes: data.decision.changes.map((c) =>
        c.element === element ? { ...c, [field]: val } : c,
      ),
    })

  const visibleChanges = data.decision.changes.filter((c) => selected.includes(c.element))

  return (
    <div className="flex flex-col gap-5">
      <Section title="What is changing">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Elements to adapt">
          {(Object.keys(ELEMENT_LABELS) as AdaptationChangeElement[]).map((el) => {
            const active = selected.includes(el)
            const disabled = cs && el === "route"
            return (
              <button
                key={el}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => toggleElement(el)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:border-primary/40",
                  disabled && "cursor-not-allowed opacity-45",
                )}
              >
                {ELEMENT_LABELS[el]}
              </button>
            )
          })}
        </div>
        {cs ? (
          <p className="text-xs text-muted-foreground">
            The route of a controlled substance cannot be changed under OCP rules.
          </p>
        ) : null}

        <ul className="flex flex-col gap-3">
          {visibleChanges.map((c) => (
            <li
              key={c.element}
              className="grid grid-cols-1 gap-3 rounded-lg border p-3 sm:grid-cols-2"
            >
              <Field
                id={`change-${c.element}-from`}
                label={`Original ${ELEMENT_LABELS[c.element].toLowerCase()}`}
                value={c.from}
                onChange={(v) => updateChange(c.element, "from", v)}
              />
              <Field
                id={`change-${c.element}-to`}
                label={`New ${ELEMENT_LABELS[c.element].toLowerCase()}`}
                value={c.to}
                disabled={cs && c.element === "route"}
                onChange={(v) => updateChange(c.element, "to", v)}
              />
            </li>
          ))}
        </ul>

        <Field
          id="dec-directions"
          label="New directions for use"
          value={data.decision.newDirections}
          onChange={(v) => setDecision({ newDirections: v })}
        />
      </Section>

      <Section title="Rationale & follow-up">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {RATIONALE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDecision({ changeRationale: preset })}
                className="rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {preset}
              </button>
            ))}
          </div>
          <TextArea
            id="dec-rationale"
            label="Rationale for the change"
            value={data.decision.changeRationale}
            onChange={(v) => setDecision({ changeRationale: v })}
          />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {MONITORING_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDecision({ monitoringPlan: preset })}
                className="rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {preset}
              </button>
            ))}
          </div>
          <TextArea
            id="dec-monitoring"
            label="Follow-up and monitoring plan"
            value={data.decision.monitoringPlan}
            onChange={(v) => setDecision({ monitoringPlan: v })}
          />
        </div>
      </Section>

      <details className="rounded-lg border border-border px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium text-muted-foreground select-none hover:text-foreground">
          Optional clinical notes (guidelines, labs)
        </summary>
        <div className="mt-3 flex flex-col gap-3">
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
