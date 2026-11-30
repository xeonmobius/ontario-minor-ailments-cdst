"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import type { AdaptationData, PharmacyDefaults } from "@/types"
import { createEmptyAdaptation } from "@/lib/adaptation/fixtures"
import { validateAdaptation } from "@/lib/adaptation/validate"
import { Button } from "@/components/ui/button"
import { StepOriginal } from "./step-original"
import { StepPatient } from "./step-patient"
import { StepControlled } from "./step-controlled"
import { StepRenewal } from "./step-renewal"
import { StepAdaptation } from "./step-adaptation"
import { StepNotify } from "./step-notify"

const STEP_LABELS = ["Original prescription", "Patient", "Controlled substance", "Decision", "Notify & generate"]

const STEP_HELP = [
  "What you hold, and the original prescription it comes from.",
  "The patient, and what makes this the right choice for them.",
  "Controlled substances carry extra rules under the College's guideline.",
  decisionTitleFor("renewal"),
  "Notify the prescriber and produce both documents.",
]

function decisionTitleFor(serviceType: "renewal" | "adaptation"): string {
  return serviceType === "adaptation"
    ? "The change you are making, and why it is safe."
    : "The quantity you are renewing, and why continuing is safe."
}

interface WizardShellProps {
  pharmacy: PharmacyDefaults | null
  serviceType: "renewal" | "adaptation"
}

/**
 * One wizard shell shared by both flows. The service type is fixed by the
 * flow the pharmacist opened — never chosen on screen.
 * State lives in memory only; leaving the route discards it.
 */
export function WizardShell({ pharmacy, serviceType }: WizardShellProps) {
  const [step, setStep] = useState(0)
  const [data, setData] = useState<AdaptationData>(() => {
    const initial = createEmptyAdaptation({
      pharmacistName: pharmacy?.pharmacistName ?? "",
      pharmacistLicense: pharmacy?.provincialLicense ?? "",
      pharmacy,
      today: todayIso(),
    })
    initial.decision.serviceType = serviceType
    return initial
  })
  const [lastFingerprint, setLastFingerprint] = useState<string | null>(null)

  // Per-step gates: Next stays disabled until this step's requirements hold.
  let stepValid: boolean
  if (step === 0) {
    stepValid = [data.original.drugName, data.original.prescriberName, data.original.prescriberContact, data.original.dateWritten].every((v) => v.trim() !== "") && data.original.source !== null
  } else if (step === 1) {
    stepValid = [data.patient.name, data.patient.address].every((v) => v.trim() !== "")
  } else if (step === 2) {
    stepValid = true
  } else if (step === 3) {
    const issues = validateAdaptation(data).map((i) => i.field)
    const decisionFields =
      serviceType === "renewal"
        ? ["decision.quantity", "decision.daysSupply", "decision.continuityRationale", "decision.consentConfirmed", "original.dateReceived"]
        : ["decision.changes", "decision.newDirections", "decision.changeRationale", "decision.monitoringPlan", "decision.consentConfirmed"]
    stepValid = !decisionFields.some((f) => issues.includes(f))
  } else {
    stepValid = false
  }

  const labels = serviceType === "renewal" ? STEP_LABELS : [...STEP_LABELS]
  const help = [...STEP_HELP]
  help[3] = decisionTitleFor(serviceType)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">
          {serviceType === "adaptation" ? "Adapt a prescription" : "Renew a prescription"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {serviceType === "adaptation"
            ? "Change the dose, dosage form, regimen or route under O. Reg. 256/24."
            : "Continue an existing prescription for continuity of care under O. Reg. 256/24."}
        </p>
      </div>

      <ol className="flex items-center" aria-label="Steps">
        {labels.map((label, i) => (
          <li key={label} className="flex flex-1 items-center last:flex-initial">
            <div className="flex items-center gap-2">
              <div
                aria-current={i === step ? "step" : undefined}
                className={cn(
                  "inline-flex items-center justify-center size-7 rounded-full text-xs font-semibold transition-colors duration-200",
                  i === step && "bg-primary text-primary-foreground",
                  i < step && "bg-primary/20 text-primary",
                  i > step && "bg-muted text-muted-foreground",
                )}
              >
                {i < step ? "✓" : i + 1}
              </div>
              <span className={cn("hidden text-xs font-medium sm:inline", i === step ? "text-foreground" : "text-muted-foreground")}>
                {label}
              </span>
            </div>
            {i < labels.length - 1 ? <div className={cn("h-px flex-1 mx-3", i < step ? "bg-primary/30" : "bg-border")} /> : null}
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted-foreground">{help[step]}</p>

      {step === 0 ? <StepOriginal data={data} onChange={setData} /> : null}
      {step === 1 ? <StepPatient data={data} onChange={setData} /> : null}
      {step === 2 ? <StepControlled data={data} onChange={setData} /> : null}
      {step === 3 ? (
        serviceType === "renewal" ? <StepRenewal data={data} onChange={setData} /> : <StepAdaptation data={data} onChange={setData} />
      ) : null}
      {step === 4 ? (
        <StepNotify data={data} onChange={setData} onFingerprint={setLastFingerprint} fingerprint={lastFingerprint} />
      ) : null}

      <div className="flex items-center justify-between border-t pt-4">
        <Button type="button" variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
          Back
        </Button>
        {step < labels.length - 1 ? (
          <Button type="button" onClick={() => setStep((s) => s + 1)} disabled={!stepValid}>
            Next
          </Button>
        ) : null}
      </div>
    </div>
  )
}

export function RenewalWizard({ pharmacy }: { pharmacy: PharmacyDefaults | null }) {
  return <WizardShell pharmacy={pharmacy} serviceType="renewal" />
}

export function AdaptationWizard({ pharmacy }: { pharmacy: PharmacyDefaults | null }) {
  return <WizardShell pharmacy={pharmacy} serviceType="adaptation" />
}

function todayIso(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
