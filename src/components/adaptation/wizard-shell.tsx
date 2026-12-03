"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import type { AdaptationData, PharmacyDefaults } from "@/types"
import { createEmptyAdaptation } from "@/lib/adaptation/fixtures"
import { Button } from "@/components/ui/button"
import { StepPatientRx } from "./step-patient-rx"
import { StepRenewal } from "./step-renewal"
import { StepAdaptation } from "./step-adaptation"
import { StepNotify } from "./step-notify"

const STEP_LABELS = ["Patient & Rx", "Decision & print"]

interface WizardShellProps {
  pharmacy: PharmacyDefaults | null
  serviceType: "renewal" | "adaptation"
}

/**
 * Streamlined 2-step shell shared by renewal (extension) and adaptation.
 * Step 1 captures the OCP-required patient + original Rx fields (with
 * controlled substance toggle inline and optional fields tucked away).
 * Step 2 captures the clinical decision, auto-filled prescriber notification,
 * and downloads both PDFs. State lives in memory only.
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
    initial.original.source = "in_hand"
    return initial
  })
  const [lastFingerprint, setLastFingerprint] = useState<string | null>(null)

  const step1Valid =
    [
      data.patient.name,
      data.patient.address,
      data.original.drugName,
      data.original.prescriberName,
      data.original.prescriberContact,
      data.original.dateWritten,
    ].every((v) => v.trim() !== "") && data.original.source !== null

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">
          {serviceType === "adaptation" ? "Adapt a prescription" : "Renew a prescription"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {serviceType === "adaptation"
            ? "Change dose, dosage form, regimen or route under O. Reg. 256/24."
            : "Continue an existing prescription for continuity of care under O. Reg. 256/24."}
        </p>
      </div>

      <ol className="flex items-center" aria-label="Steps">
        {STEP_LABELS.map((label, i) => (
          <li key={label} className="flex flex-1 items-center last:flex-initial">
            <div className="flex items-center gap-2">
              <div
                aria-current={i === step ? "step" : undefined}
                className={cn(
                  "inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-200",
                  i === step && "bg-primary text-primary-foreground",
                  i < step && "bg-primary/20 text-primary",
                  i > step && "bg-muted text-muted-foreground",
                )}
              >
                {i < step ? "✓" : i + 1}
              </div>
              <span
                className={cn(
                  "text-xs font-medium",
                  i === step ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
            </div>
            {i < STEP_LABELS.length - 1 ? (
              <div
                className={cn(
                  "mx-3 h-px flex-1",
                  i < step ? "bg-primary/30" : "bg-border",
                )}
              />
            ) : null}
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <StepPatientRx data={data} onChange={setData} />
      ) : (
        <div className="flex flex-col gap-6">
          {serviceType === "renewal" ? (
            <StepRenewal data={data} onChange={setData} />
          ) : (
            <StepAdaptation data={data} onChange={setData} />
          )}
          <StepNotify
            data={data}
            onChange={setData}
            onFingerprint={setLastFingerprint}
            fingerprint={lastFingerprint}
          />
        </div>
      )}

      <div className="flex items-center justify-between border-t pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => setStep(0)}
          disabled={step === 0}
        >
          Back
        </Button>
        {step === 0 ? (
          <Button type="button" onClick={() => setStep(1)} disabled={!step1Valid}>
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
