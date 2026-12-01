"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AbandonmentReason,
  Ailment,
  ConsentCapture,
  NonPrescribeReason,
  PatientInfo,
  PharmacistSignature,
  PharmacistSigningState,
  PharmacyDefaults,
  RecalledSig,
  SelectedRx,
} from "@/types"
import { WizardNav, StepIndicator } from "./wizard-nav"
import { StepPatient } from "./step-patient"
import { StepRedFlags } from "./step-redflags"
import { StepRx } from "./step-rx"
import { StepGenerate } from "./step-generate"
// PDF documents (~1.2 MB via @react-pdf/renderer) load on demand at
// download time — see pdf-helpers. Never import them statically.
import { AbandonDialog } from "./abandon-dialog"
import { ConsentPanel } from "@/components/consent/consent-panel"
import { PharmacistSignaturePanel } from "@/components/signature/pharmacist-signature-panel"
import { downloadPdf } from "@/lib/pdf-helpers"
import { reserveTxId } from "@/lib/prescription-actions"
import { saveAssessment } from "@/lib/phi/assessment-store"
import { saveConsentAction } from "@/lib/consent-actions"
import { applySignatureAction } from "@/lib/signature-actions"
import { getRecalledSigAction } from "@/lib/sig-recall-actions"
import { getSigDefault } from "@/lib/clinical/sig-defaults"
import {
  NON_PRESCRIBE_REASONS,
  REASON_TAXONOMY_VERSION,
  computeReasonTaxonomyHash,
  getReasonOption,
} from "@/lib/non-prescribe/reasons"
import { Button } from "@/components/ui/button"

const defaultPatient: PatientInfo = {
  name: "",
  dob: "",
  sex: "",
  address: "",
  city: "",
  postalCode: "",
  phone: "",
  doctorName: "",
  doctorPhone: "",
  doctorFax: "",
  doctorAddress: "",
  encounterType: "",
}

interface WizardContainerProps {
  ailment: Ailment
  pharmacy: PharmacyDefaults | null
  enrolledSignature: PharmacistSignature | null
}

export function WizardContainer({ ailment, pharmacy, enrolledSignature }: WizardContainerProps) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [patient, setPatient] = useState<PatientInfo>(defaultPatient)
  const [redFlagsChecked, setRedFlagsChecked] = useState<string[]>([])
  const [symptomsChecked, setSymptomsChecked] = useState<string[]>([])
  const [assessmentNotes, setAssessmentNotes] = useState("")
  const [selectedRx, setSelectedRx] = useState<SelectedRx | null>(null)
  const [nonRxChecked, setNonRxChecked] = useState<string[]>([])
  const [isReferral, setIsReferral] = useState(false)

  const [nonPrescribeReason, setNonPrescribeReason] = useState<NonPrescribeReason | null>(null)
  const [nonPrescribeRationale, setNonPrescribeRationale] = useState("")
  const [abandonOpen, setAbandonOpen] = useState(false)
  const [recalled, setRecalled] = useState<RecalledSig | null>(null)
  const [consent, setConsent] = useState<ConsentCapture | null>(null)
  const [signing, setSigning] = useState<PharmacistSigningState | null>(null)

  const hasRedFlags = redFlagsChecked.length > 0
  const isNonPrescribe = nonPrescribeReason !== null

  const canNext =
    step === 0
      ? !!(patient.name && patient.dob)
      : step === 1
        ? redFlagsChecked.length === 0
        : step === 2
          ? selectedRx !== null || nonPrescribeReason !== null
          : true

  const rationaleValid =
    nonPrescribeReason !== "other" || nonPrescribeRationale.trim().length > 0
  const canDownloadNonPrescribe = !!nonPrescribeReason && rationaleValid

  function handleBack() {
    setStep((s) => Math.max(0, s - 1))
  }

  function handleNext() {
    if (!canNext) return
    setStep((s) => Math.min(3, s + 1))
  }

  // Resolve the best-available pre-fill with a strict precedence:
  // recalled (patient-specific, Phase 2) > smart-sig default (Phase 1) > generic.
  // The recalled values apply only when the recalled drug matches the selection,
  // because a sig is drug-specific. Every field stays pharmacist-editable.
  function handleSelectRx(rx: Ailment["rxOptions"][number]) {
    const smart = getSigDefault(ailment.slug, rx.drug)
    const sameDrugRecall =
      recalled && recalled.drug === rx.drug ? recalled : null
    const base = smart
      ? { sig: smart.sig, quantity: smart.quantity, refills: smart.refills, duration: smart.duration }
      : { sig: rx.dose, quantity: "1", refills: "0", duration: "" }
    setSelectedRx({
      ...rx,
      ...(sameDrugRecall
        ? {
            sig: sameDrugRecall.sig,
            quantity: sameDrugRecall.quantity,
            refills: sameDrugRecall.refills,
            duration: sameDrugRecall.duration,
          }
        : base),
    })
    setNonPrescribeReason(null)
    setNonPrescribeRationale("")
  }

  function handleSelectedRxChange(rx: SelectedRx) {
    setSelectedRx(rx)
  }

  function handleNonPrescribeReasonChange(reason: NonPrescribeReason | null) {
    setNonPrescribeReason(reason)
    if (reason !== null) {
      setSelectedRx(null)
    }
  }

  function handleReferral() {
    setIsReferral(true)
    setStep(3)
  }

  // Fetch this patient's last-used Rx for the current drug once the pharmacist
  // reaches the Rx step. Identity is complete by step 2. Re-fires on drug change
  // (one recall per selected drug). The action short-circuits to null in Phase 1
  // (flag off), so this incurs no database cost until persistence is live.
  useEffect(() => {
    if (step !== 2) return
    if (!patient.name || !patient.dob) return
    const drug = selectedRx?.drug ?? ""
    let cancelled = false
    getRecalledSigAction({
      ailmentId: ailment.id,
      drug,
      patient: { name: patient.name, dob: patient.dob },
    })
      .then((result) => {
        if (!cancelled) setRecalled(result)
      })
      .catch(() => {
        if (!cancelled) setRecalled(null)
      })
    return () => {
      cancelled = true
    }
  }, [step, selectedRx?.drug, patient.name, patient.dob, ailment.id])

  async function handleDownloadReferral() {
    if (!consent || !signing) return
    const dateOfAssessment = new Date().toLocaleDateString("en-CA")
    const result = await reserveTxId()
    const txId = result.txId ?? null
    // Consent authorises recording (incl. disclosure to the physician), so it is
    // captured before the referral document is produced (fail-closed).
    const consentRes = txId
      ? await saveConsentAction({
          consent,
          patient: { name: patient.name, dob: patient.dob },
          assessmentTxId: txId,
        })
      : { consentId: null }
    // Pharmacist e-signature per-act binding (roadmap #11). Phase-1 no-op stub
    // returns nulls; the stroke renders on the PDF from React state regardless.
    const sigRes = txId
      ? await applySignatureAction({ assessmentTxId: txId })
      : { signedAt: null, signatureId: null }
    const { ReferralPdf } = await import("./referral-pdf")
    const doc = <ReferralPdf
      ailment={ailment}
      patient={patient}
      redFlagsChecked={redFlagsChecked}
      dateOfAssessment={dateOfAssessment}
      pharmacy={pharmacy}
      consentSignatureDataUrl={consent.signatureDataUrl}
      consentSignerName={consent.signerName}
      consentSignerRelationship={consent.signerRelationship}
      consentCaptureMethod={consent.captureMethod}
      consentStatementVersion={consent.statementVersion}
      consentCapturedAt={consent.capturedAt}
      pharmacistSignatureDataUrl={signing.signatureDataUrl}
      pharmacistSignedAt={(sigRes.signedAt ?? signing.signedAt) ?? undefined}
      pharmacistAttestationVersion={signing.attestationVersion}
    />
    await downloadPdf(doc, `referral-${dateOfAssessment}${txId ? `-${txId}` : ""}.pdf`)
    if (txId) {
      await saveAssessment({
        patient,
        ailmentId: ailment.id,
        ailmentName: ailment.name,
        txId,
        redFlagsChecked,
        hasRedFlag: true,
        symptomsChecked,
        assessmentNotes,
        selectedRx: selectedRx,
        nonRxChecked,
        isReferral: true,
        outcome: "referred",
        consentId: consentRes.consentId ?? undefined,
        pharmacistSignatureId: sigRes.signatureId ?? undefined,
        signedAt: sigRes.signedAt ?? undefined,
        signingAttestationVersion: sigRes.signatureId ? signing.attestationVersion : undefined,
      })
    }
  }

  async function handleDownloadNonPrescribe() {
    if (!canDownloadNonPrescribe || !nonPrescribeReason) return
    const dateOfAssessment = new Date().toLocaleDateString("en-CA")
    const reasonOption = getReasonOption(nonPrescribeReason)
    const reasonLabel = reasonOption?.label ?? nonPrescribeReason

    try {
      if (nonPrescribeReason === "referred_to_physician") {
        const { ReferralPdf } = await import("./referral-pdf")
        const doc = (
          <ReferralPdf
            ailment={ailment}
            patient={patient}
            redFlagsChecked={[]}
            dateOfAssessment={dateOfAssessment}
            pharmacy={pharmacy}
            referralContext="non_red_flag"
            referralReason={nonPrescribeRationale}
          />
        )
        await downloadPdf(doc, `referral-${dateOfAssessment}.pdf`)
      } else {
        const { NonPrescribePdf } = await import("./non-prescribe-pdf")
        const doc = (
          <NonPrescribePdf
            ailment={ailment}
            patient={patient}
            reason={nonPrescribeReason}
            reasonLabel={reasonLabel}
            rationale={nonPrescribeRationale}
            nonRxChecked={nonRxChecked}
            assessmentNotes={assessmentNotes}
            dateOfAssessment={dateOfAssessment}
            pharmacy={pharmacy}
          />
        )
        await downloadPdf(doc, `non-prescribe-${dateOfAssessment}.pdf`)
      }

      const result = await reserveTxId()
      const txId = result.txId ?? ""
      await saveAssessment({
        patient,
        ailmentId: ailment.id,
        ailmentName: ailment.name,
        txId,
        redFlagsChecked,
        hasRedFlag: false,
        symptomsChecked,
        assessmentNotes,
        selectedRx: null,
        nonRxChecked,
        isReferral: false,
        outcome: "not_prescribed",
        nonPrescribeReason,
        nonPrescribeRationale: nonPrescribeRationale || undefined,
        reasonTaxonomyVersion: REASON_TAXONOMY_VERSION,
        reasonTaxonomyHash: computeReasonTaxonomyHash(NON_PRESCRIBE_REASONS),
      })
    } catch (err) {
      console.error("Non-prescribe document failed:", err)
    }
  }

  async function handleAbandon(reason: AbandonmentReason, note: string) {
    setAbandonOpen(false)
    if (patient.name && patient.dob) {
      try {
        await saveAssessment({
          patient,
          ailmentId: ailment.id,
          ailmentName: ailment.name,
          txId: "",
          redFlagsChecked,
          hasRedFlag: hasRedFlags,
          symptomsChecked,
          assessmentNotes: note,
          selectedRx: null,
          nonRxChecked,
          isReferral: false,
          outcome: "abandoned",
          abandonmentReason: reason,
        })
      } catch (err) {
        console.error("Abandoned-save failed:", err)
      }
    }
    router.push("/assess")
  }

  const reasonOption = getReasonOption(nonPrescribeReason)

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center size-6 rounded bg-primary/10 text-primary text-xs font-bold">
            {ailment.id.split("-")[0]}
          </span>
          <h2 className="text-xl font-bold tracking-tight">{ailment.name}</h2>
        </div>
        <p className="text-xs text-muted-foreground pl-8">Ontario Minor Ailment Assessment</p>
      </div>

      <StepIndicator step={step} />

      <div className="bg-card border rounded-lg p-6">
        <div
          key={step}
          className="motion-safe:animate-in"
        >
          {step === 0 && <StepPatient patient={patient} onChange={setPatient} />}
          {step === 1 && (
            <StepRedFlags
              ailment={ailment}
              redFlagsChecked={redFlagsChecked}
              onRedFlagChange={setRedFlagsChecked}
              symptomsChecked={symptomsChecked}
              onSymptomChange={setSymptomsChecked}
              assessmentNotes={assessmentNotes}
              onNotesChange={setAssessmentNotes}
            />
          )}
          {step === 2 && (
            <StepRx
              ailment={ailment}
              selectedRx={selectedRx}
              recalled={recalled}
              onSelect={handleSelectRx}
              onSelectedRxChange={handleSelectedRxChange}
              nonRxChecked={nonRxChecked}
              onNonRxChange={setNonRxChecked}
              nonPrescribeReason={nonPrescribeReason}
              onNonPrescribeReasonChange={handleNonPrescribeReasonChange}
              nonPrescribeRationale={nonPrescribeRationale}
              onNonPrescribeRationaleChange={setNonPrescribeRationale}
            />
          )}
          {step === 3 && isReferral && (
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-2">
                <span className="text-destructive text-lg">⚠</span>
                <h3 className="text-lg font-semibold">Referral Required</h3>
              </div>
              <p className="text-sm text-muted-foreground">Red flag(s) detected — this patient must be referred to their primary care physician.</p>
              <div className="bg-card border rounded-lg p-4">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="font-semibold">Patient:</span> {patient.name}</div>
                  <div><span className="font-semibold">DOB:</span> {patient.dob}</div>
                  <div><span className="font-semibold">Ailment:</span> {ailment.name}</div>
                  {patient.doctorName && <div><span className="font-semibold">Physician:</span> Dr. {patient.doctorName}</div>}
                </div>
                <div className="mt-3">
                  <span className="font-semibold text-sm">Red Flags:</span>
                  <ul className="mt-1 flex flex-col gap-1">
                    {redFlagsChecked.map((flag) => (
                      <li key={flag} className="text-sm text-destructive flex items-center gap-2">
                        <span>⚠</span> {flag}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <ConsentPanel
                ailmentName={ailment.name}
                pharmacyName={pharmacy?.pharmacyName ?? ""}
                encounterType={patient.encounterType}
                value={consent}
                onChange={setConsent}
              />
              <PharmacistSignaturePanel
                enrolled={enrolledSignature}
                pharmacistName={pharmacy?.pharmacistName ?? ""}
                license={pharmacy?.provincialLicense ?? null}
                documentType="referral"
                value={signing}
                onChange={setSigning}
              />
              <Button variant="destructive" onClick={handleDownloadReferral} disabled={!consent || !signing}>
                Download Referral PDF
              </Button>
              <p className="text-xs text-muted-foreground">Print and fax this referral to the patient&apos;s family physician.</p>
            </div>
          )}
          {step === 3 && isNonPrescribe && nonPrescribeReason && (
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold">No Prescription Issued</h3>
              </div>
              <div className="bg-card border rounded-lg p-4">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="font-semibold">Patient:</span> {patient.name}</div>
                  <div><span className="font-semibold">DOB:</span> {patient.dob}</div>
                  <div><span className="font-semibold">Ailment:</span> {ailment.name}</div>
                  <div><span className="font-semibold">Reason:</span> {reasonOption?.label ?? nonPrescribeReason}</div>
                </div>
                {nonPrescribeRationale && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    <span className="font-semibold text-foreground">Rationale:</span> {nonPrescribeRationale}
                  </p>
                )}
                {nonRxChecked.length > 0 && (
                  <div className="mt-3">
                    <span className="font-semibold text-sm">Self-care advice discussed:</span>
                    <ul className="mt-1 flex flex-col gap-1">
                      {nonRxChecked.map((item) => (
                        <li key={item} className="text-sm flex items-center gap-2">
                          <span>✓</span> {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <Button onClick={handleDownloadNonPrescribe} disabled={!canDownloadNonPrescribe}>
                Download Non-Prescribe Documentation PDF
              </Button>
              {!rationaleValid && (
                <p className="text-xs text-destructive">
                  A clinical rationale is required when &quot;Other&quot; is selected.
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Print and retain this record. It is the durable legal artefact for this assessment.
              </p>
            </div>
          )}
          {step === 3 && !isReferral && !isNonPrescribe && selectedRx && (
            <StepGenerate
              ailment={ailment}
              patient={patient}
              selectedRx={selectedRx}
              assessmentNotes={assessmentNotes}
              symptomsChecked={symptomsChecked}
              nonRxChecked={nonRxChecked}
              pharmacy={pharmacy}
              consent={consent}
              onConsentChange={setConsent}
              enrolledSignature={enrolledSignature}
              signing={signing}
              onSigningChange={setSigning}
            />
          )}
        </div>
      </div>

      <WizardNav step={step} canNext={canNext} onBack={handleBack} onNext={handleNext} hasRedFlags={hasRedFlags && step === 1} onReferral={handleReferral} />

      <div className="flex justify-center pt-1">
        <Button variant="link" className="text-muted-foreground text-xs" onClick={() => setAbandonOpen(true)}>
          Assessment Not Completed
        </Button>
      </div>
      <AbandonDialog
        open={abandonOpen}
        hasPatientIdentity={!!(patient.name && patient.dob)}
        onCancel={() => setAbandonOpen(false)}
        onConfirm={handleAbandon}
      />
    </div>
  )
}
