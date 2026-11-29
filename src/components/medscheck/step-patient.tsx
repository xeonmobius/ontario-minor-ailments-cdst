"use client"

import type { MedsCheckData, MedsCheckAddress } from "@/types"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Field, Section } from "./fields"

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

      <Section title="Patient acknowledgement">
        <p className="text-sm text-muted-foreground">
          MedsCheck is voluntary and paid for by the Government of Ontario. The completed Personal Medication Record is
          shared with the patient&apos;s primary prescriber. The patient or agent signs the Acknowledgement form, in Reader or
          on the printout.
        </p>
        <Field
          id="ack-date"
          label="Date the acknowledgement was signed"
          type="date"
          value={data.acknowledgementDate}
          onChange={(v) => onChange({ ...data, acknowledgementDate: v })}
        />
        <div className="flex items-start gap-2">
          <Checkbox
            id="ack-confirmed"
            checked={data.acknowledgementConfirmed}
            onCheckedChange={(checked) => onChange({ ...data, acknowledgementConfirmed: checked === true })}
          />
          <Label htmlFor="ack-confirmed" className="font-normal leading-snug">
            The patient or agent has agreed to the MedsCheck Annual service and will sign the acknowledgement
          </Label>
        </div>
      </Section>
    </div>
  )
}
