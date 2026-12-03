"use client"

import { useActionState, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ClipboardList, ShieldCheck, Printer, Check } from "lucide-react"
import { saveLicenceNumber } from "@/lib/auth-actions"
import { ErrorBanner } from "@/components/error-banner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { ActionState } from "@/lib/action-state"

interface PharmacyPreview {
  name: string
  address: string
  city: string
  province: string
  postalCode: string
  phone: string
  fax: string | null
}

export function OnboardingFlow({
  firstName,
  fullName,
  initialLicence,
  pharmacy,
}: {
  firstName: string
  fullName: string
  initialLicence: string
  pharmacy: PharmacyPreview | null
}) {
  const router = useRouter()
  const hasInitialLicence = Boolean(initialLicence.trim())
  const [step, setStep] = useState<1 | 2>(hasInitialLicence ? 2 : 1)
  const [licence, setLicence] = useState(initialLicence)
  const [state, formAction, pending] = useActionState(saveLicenceNumber, null)

  useEffect(() => {
    if ((state as ActionState | null)?.success) {
      setStep(2)
    }
  }, [state])

  function finishOnboarding() {
    router.replace("/assess")
  }

  const trimmedLicence = licence.trim()
  const addressLine = pharmacy
    ? [pharmacy.address, pharmacy.city, pharmacy.province, pharmacy.postalCode]
        .filter(Boolean)
        .join(", ")
    : "Ontario Pharmacy"

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Minimal one-way onboarding bar — no back button trapping the user */}
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-sm font-bold tracking-tight text-primary-foreground">
              Rx
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-foreground">
                {pharmacy?.name || "Ontario Minor Ailments CDST"}
              </p>
              <p className="text-xs text-muted-foreground">Account setup</p>
            </div>
          </div>

          <div
            className="flex items-center gap-2 text-xs font-medium text-muted-foreground tabular-nums"
            aria-label={`Step ${step} of 2`}
          >
            <span className="flex items-center gap-1.5">
              <span
                className={
                  step === 2
                    ? "flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground"
                    : "flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground"
                }
              >
                {step === 2 ? <Check className="size-3" strokeWidth={2.5} /> : "1"}
              </span>
              <span className="hidden sm:inline text-foreground">Licence</span>
            </span>
            <span className="h-px w-5 bg-border" aria-hidden />
            <span className="flex items-center gap-1.5">
              <span
                className={
                  step === 2
                    ? "flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground"
                    : "flex size-5 items-center justify-center rounded-full border border-border text-muted-foreground"
                }
              >
                2
              </span>
              <span className={step === 2 ? "hidden sm:inline text-foreground" : "hidden sm:inline"}>
                Ready
              </span>
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 items-center px-6 py-10 sm:py-14">
        {step === 1 ? (
          <div
            key="step-1"
            className="motion-safe:animate-in grid w-full items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-12"
          >
            {/* Left: Single clear task */}
            <div className="space-y-6">
              <div className="space-y-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {firstName ? `Welcome, ${firstName}.` : "Welcome."}
                </h1>
                <p className="text-base leading-relaxed text-muted-foreground">
                  Add your OCP licence number so every prescription and doctor letter prints ready to sign.
                </p>
              </div>

              <form action={formAction} className="space-y-5">
                {(state as ActionState | null)?.error && (
                  <ErrorBanner>{(state as ActionState).error}</ErrorBanner>
                )}

                <div className="space-y-2">
                  <Label htmlFor="provincialLicense" className="text-base font-semibold">
                    OCP licence number
                  </Label>
                  <Input
                    id="provincialLicense"
                    name="provincialLicense"
                    value={licence}
                    onChange={(e) => setLicence(e.target.value)}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="e.g. 123456"
                    required
                    className="h-12 rounded-lg bg-card px-3.5 text-lg tabular-nums"
                  />
                </div>

                <div className="space-y-3 pt-1">
                  <Button
                    type="submit"
                    size="lg"
                    className="h-12 w-full rounded-lg text-base font-medium"
                    disabled={pending}
                  >
                    {pending ? "Saving..." : "Save and continue"}
                  </Button>

                  <button
                    type="button"
                    onClick={finishOnboarding}
                    className="flex h-11 w-full items-center justify-center rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Skip for now
                  </button>
                </div>
              </form>
            </div>

            {/* Right: Live prescription header preview on warm counter surface */}
            <div className="rounded-xl bg-[oklch(0.93_0.007_90)] p-5 dark:bg-muted/60 sm:p-6">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Prescription header preview
                </span>
                <span className="rounded-full bg-card px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-foreground/10">
                  Sample
                </span>
              </div>

              <div className="rounded bg-white p-6 font-serif text-[oklch(0.18_0.02_250)] shadow-[0_20px_44px_-22px_rgba(28,43,43,0.45),0_1px_0_rgba(28,43,43,0.08)]">
                <div className="border-b-2 border-[oklch(0.42_0.1_190)] pb-3">
                  <p className="text-lg font-bold leading-snug">
                    {pharmacy?.name || "Your Pharmacy"}
                  </p>
                  <p className="mt-0.5 text-xs text-[oklch(0.42_0.02_250)]">
                    {addressLine}
                  </p>
                  {pharmacy?.phone ? (
                    <p className="mt-0.5 text-xs tabular-nums text-[oklch(0.42_0.02_250)]">
                      Tel: {pharmacy.phone}
                      {pharmacy.fax ? ` · Fax: ${pharmacy.fax}` : ""}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.09em] text-[oklch(0.45_0.02_250)]">
                      Prescribing Pharmacist
                    </p>
                    <p className="mt-1 text-base font-medium">
                      {fullName || "Pharmacist Name"}, RPh
                    </p>
                    <p className="mt-0.5 text-sm tabular-nums">
                      OCP Licence #{" "}
                      <span
                        className={
                          trimmedLicence
                            ? "font-semibold text-[oklch(0.38_0.1_190)]"
                            : "text-[oklch(0.58_0.02_250)]"
                        }
                      >
                        {trimmedLicence || "______"}
                      </span>
                    </p>
                  </div>

                  <div className="pt-5">
                    <div className="border-t border-[oklch(0.18_0.02_250)]/40 pt-1.5">
                      <p className="font-sans text-[11px] text-[oklch(0.45_0.02_250)]">
                        Pharmacist signature (signed by pen after printing)
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div
            key="step-2"
            className="motion-safe:animate-in mx-auto w-full max-w-xl space-y-8"
          >
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {firstName ? `You're ready, ${firstName}.` : "You're ready."}
              </h1>
              <p className="text-base leading-relaxed text-muted-foreground">
                Open any of Ontario&apos;s 19 minor ailments when your next patient is at the counter.
              </p>
            </div>

            {/* Flat ruled summary — no nested cards, one consistent icon family */}
            <ul className="divide-y divide-border border-y border-border">
              <li className="flex items-start gap-4 py-4">
                <ClipboardList
                  className="mt-0.5 size-5 shrink-0 text-primary"
                  strokeWidth={1.75}
                  aria-hidden
                />
                <div>
                  <p className="text-base font-semibold text-foreground">
                    19 Ontario minor ailments
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                    Step-by-step clinical protocols under O. Reg. 256/24.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4 py-4">
                <ShieldCheck
                  className="mt-0.5 size-5 shrink-0 text-primary"
                  strokeWidth={1.75}
                  aria-hidden
                />
                <div>
                  <p className="text-base font-semibold text-foreground">
                    Red flags built in
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                    Unsafe cases stop prescribing automatically and prepare a referral note.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4 py-4">
                <Printer
                  className="mt-0.5 size-5 shrink-0 text-primary"
                  strokeWidth={1.75}
                  aria-hidden
                />
                <div>
                  <p className="text-base font-semibold text-foreground">
                    Print and sign with a pen
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                    Prescription and prescriber notification come out pre-filled with your details.
                  </p>
                </div>
              </li>
            </ul>

            <Button
              type="button"
              size="lg"
              onClick={finishOnboarding}
              className="h-12 w-full rounded-lg text-base font-medium"
            >
              Open minor ailments
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}
