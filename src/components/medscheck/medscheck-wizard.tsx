"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { cn } from "@/lib/utils"
import type { MedsCheckData, PharmacyDefaults } from "@/types"
import { createEmptyMedsCheck } from "@/lib/medscheck/defaults"
import { todayIsoDate } from "@/lib/medscheck/data-xml"
import { eligibilityWarning } from "@/lib/medscheck/validate"
import { Button } from "@/components/ui/button"
import { StepPatient } from "./step-patient"
import { StepMedications } from "./step-medications"
import { StepReview } from "./step-review"

const StepGenerate = dynamic(
  () => import("./step-generate").then((m) => m.StepGenerate),
  {
    loading: () => (
      <p className="text-sm text-muted-foreground">Loading document generator…</p>
    ),
  },
)

const STEP_LABELS = ["Patient", "Medications", "Review notes", "Generate"]

const STEP_HELP = [
  "Patient, primary care provider, and the patient's signature on the acknowledgement.",
  "Every medication the patient takes, entered once.",
  "The pharmacist's review, in the ministry's own wording.",
  "Nothing is saved. Download the forms, then sign them in Adobe Reader.",
]

/**
 * MedsCheck Annual: one entry, four ministry forms. State lives in memory
 * only — leaving this route discards it. Nothing is persisted, sent to a
 * server, or logged.
 */
export function MedsCheckWizard({ pharmacy }: { pharmacy: PharmacyDefaults | null }) {
  const [step, setStep] = useState(0)
  const [data, setData] = useState<MedsCheckData>(() =>
    createEmptyMedsCheck({
      pharmacistName: pharmacy?.pharmacistName ?? "",
      pharmacistLicense: pharmacy?.provincialLicense ?? "",
      pharmacy,
      today: todayIsoDate(),
    }),
  )

  // Step 0 waits for the patient's signature (or the choice to sign on paper); step 1 waits for a medication list
  // and, if the prescription count is low, for the pharmacist's confirmation.
  const needsEligibilityConfirmation =
    step === 1 && data.medications.length > 0 && eligibilityWarning(data) !== null && !data.eligibilityConfirmed
  const canNext =
    step === 0 ? data.patientSignature !== null || data.signatureOnPaper : step === 1 ? data.medications.length > 0 && !needsEligibilityConfirmation : true

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">MedsCheck Annual</h1>
        <p className="text-sm text-muted-foreground">Ontario medication review — one entry fills the four ministry forms.</p>
      </div>

      <ol className="flex items-center" aria-label="Steps">
        {STEP_LABELS.map((label, i) => (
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
            {i < STEP_LABELS.length - 1 ? <div className={cn("h-px flex-1 mx-3", i < step ? "bg-primary/30" : "bg-border")} /> : null}
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted-foreground">{STEP_HELP[step]}</p>

      {step === 0 ? <StepPatient data={data} onChange={setData} /> : null}
      {step === 1 ? <StepMedications data={data} onChange={setData} /> : null}
      {step === 2 ? <StepReview data={data} onChange={setData} /> : null}
      {step === 3 ? <StepGenerate data={data} /> : null}

      <div className="flex items-center justify-between border-t pt-4">
        <Button type="button" variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
          Back
        </Button>
        {step < STEP_LABELS.length - 1 ? (
          <Button type="button" onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
            Next
          </Button>
        ) : null}
      </div>
    </div>
  )
}
