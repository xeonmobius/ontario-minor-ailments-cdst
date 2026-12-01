"use client"

import dynamic from "next/dynamic"
import type { MedsCheckData, MedsCheckAddress } from "@/types"
import { Button } from "@/components/ui/button"
import { Field, Section } from "./fields"

// signature_pad touches window/document; load the canvas client-only.
const SignaturePad = dynamic(
  () => import("@/components/consent/signature-pad").then((m) => m.SignaturePad),
  { ssr: false },
)

interface StepProps {
  data: MedsCheckData
  onChange: (next: MedsCheckData) => void
}

export function StepPatient({ data, onChange }: StepProps) {
  const setPatient = (patch: Partial<MedsCheckData["patient"]>) => onChange({ ...data, patient: { ...data.patient, ...patch } })
  const setAddress = (patch: Partial<MedsCheckAddress>) =>
    setPatient({ address: { ...data.patient.address, ...patch } })
  const setCaregiver = (patch: Partial<MedsCheckData["caregiver"]>) =>
    onChange({ ...data, caregiver: { ...data.caregiver, ...patch } })
  const setProvider = (patch: Partial<MedsCheckData["provider"]>) =>
    onChange({ ...data, provider: { ...data.provider, ...patch } })

  return (
    <div className="flex flex-col gap-6">
      <Section title="Patient">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field id="pt-last" label="Patient last name" value={data.patient.lastName} onChange={(v) => setPatient({ lastName: v })} />
          <Field id="pt-first" label="Patient first name" value={data.patient.firstName} onChange={(v) => setPatient({ firstName: v })} />
          <Field id="pt-dob" label="Date of birth" type="date" value={data.patient.dateOfBirth} onChange={(v) => setPatient({ dateOfBirth: v })} />
          <Field id="pt-gender" label="Gender" value={data.patient.gender} onChange={(v) => setPatient({ gender: v })} />
          <Field id="pt-hcn" label="Health card number" value={data.patient.healthCardNumber} onChange={(v) => setPatient({ healthCardNumber: v })} />
          <Field id="pt-phone" label="Phone" value={data.patient.phone} onChange={(v) => setPatient({ phone: v })} />
          <Field id="pt-email" label="Email" optional value={data.patient.email} onChange={(v) => setPatient({ email: v })} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field id="pt-unit" label="Unit number" optional value={data.patient.address.unitNo} onChange={(v) => setAddress({ unitNo: v })} />
          <Field id="pt-street-no" label="Street number" value={data.patient.address.streetNo} onChange={(v) => setAddress({ streetNo: v })} />
          <Field id="pt-street" label="Street name" value={data.patient.address.streetName} onChange={(v) => setAddress({ streetName: v })} />
          <Field id="pt-po" label="PO box" optional value={data.patient.address.poBox} onChange={(v) => setAddress({ poBox: v })} />
          <Field id="pt-city" label="City or town" value={data.patient.address.city} onChange={(v) => setAddress({ city: v })} />
          <Field id="pt-prov" label="Province" value={data.patient.address.province} onChange={(v) => setAddress({ province: v })} />
          <Field id="pt-postal" label="Postal code" value={data.patient.address.postalCode} onChange={(v) => setAddress({ postalCode: v })} />
        </div>
      </Section>

      <Section title="Caregiver or patient&apos;s agent">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field id="cg-last" label="Caregiver last name" optional value={data.caregiver.lastName} onChange={(v) => setCaregiver({ lastName: v })} />
          <Field id="cg-first" label="Caregiver first name" optional value={data.caregiver.firstName} onChange={(v) => setCaregiver({ firstName: v })} />
          <Field id="cg-phone" label="Caregiver phone" optional value={data.caregiver.phone} onChange={(v) => setCaregiver({ phone: v })} />
          <Field id="cg-email" label="Caregiver email" optional value={data.caregiver.email} onChange={(v) => setCaregiver({ email: v })} />
        </div>
      </Section>

      <Section title="Primary care provider">
        <p className="text-sm text-muted-foreground">The prescriber the notification is sent to.</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field id="pcp-last" label="Primary care provider last name" value={data.provider.lastName} onChange={(v) => setProvider({ lastName: v })} />
          <Field id="pcp-first" label="Primary care provider first name" value={data.provider.firstName} onChange={(v) => setProvider({ firstName: v })} />
          <Field id="pcp-desig" label="Designation" optional value={data.provider.designation} onChange={(v) => setProvider({ designation: v })} />
          <Field id="pcp-phone" label="Primary care provider phone" optional value={data.provider.phone} onChange={(v) => setProvider({ phone: v })} />
          <Field id="pcp-fax" label="Primary care provider fax number" value={data.provider.faxNumber} onChange={(v) => setProvider({ faxNumber: v })} />
          <Field id="pcp-email" label="Primary care provider email" optional value={data.provider.email} onChange={(v) => setProvider({ email: v })} />
        </div>
      </Section>

      <Section title="Patient Acknowledgement">
        <p className="text-sm text-muted-foreground">
          MedsCheck is voluntary and paid for by the Government of Ontario. The completed Personal Medication Record is
          shared with the patient&apos;s primary prescriber. The patient or agent signs here, or on the printed form.
          The pharmacist always signs the printed Record and Notification with a pen.
        </p>
        <Field
          id="ack-date"
          label="Date the acknowledgement was signed"
          type="date"
          value={data.acknowledgementDate}
          onChange={(v) => onChange({ ...data, acknowledgementDate: v })}
        />
        {data.signatureOnPaper ? (
          <div className="flex flex-col items-start gap-2">
            <p className="text-sm">
              Signing on screen is skipped. The patient and the pharmacist both sign the printed forms with a pen.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChange({ ...data, signatureOnPaper: false })}
            >
              Capture signature on screen instead
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <SignaturePad
              ariaLabel="Patient or agent signature"
              requireMeaningfulStroke
              trim
              hint="Sign above with a finger, stylus or mouse."
              onChange={(signature) => onChange({ ...data, patientSignature: signature })}
            />
            <p className="text-xs text-muted-foreground">
              Draw a full signature. A dot or a short mark does not count. Nothing drawn here is saved anywhere.
            </p>
            <Button
              type="button"
              variant="outline"
              className="self-start"
              onClick={() => onChange({ ...data, signatureOnPaper: true, patientSignature: null })}
            >
              Skip: patient will sign the printed form with a pen
            </Button>
          </div>
        )}
      </Section>
    </div>
  )
}
