"use client"

import type { AdaptationData } from "@/types"
import { Field, Section, TextArea } from "./fields"

export function StepPatient({ data, onChange }: { data: AdaptationData; onChange: (next: AdaptationData) => void }) {
  const setPatient = (patch: Partial<AdaptationData["patient"]>) =>
    onChange({ ...data, patient: { ...data.patient, ...patch } })
  return (
    <div className="flex flex-col gap-6">
      <Section title="Patient">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id="pat-name" label="Patient's name" value={data.patient.name} onChange={(v) => setPatient({ name: v })} />
          <Field id="pat-address" label="Patient's address" value={data.patient.address} onChange={(v) => setPatient({ address: v })} />
          <Field id="pat-city" label="City or town" optional value={data.patient.city} onChange={(v) => setPatient({ city: v })} />
          <Field id="pat-prov" label="Province" optional value={data.patient.province} onChange={(v) => setPatient({ province: v })} />
          <Field id="pat-postal" label="Postal code" optional value={data.patient.postalCode} onChange={(v) => setPatient({ postalCode: v })} />
        </div>
      </Section>
      <Section title="Relevant patient information">
        <p className="text-sm text-muted-foreground">
          The guideline requires enough information to identify drug therapy problems, contraindications and precautions
          before prescribing. Screen against the pharmacy management system.
        </p>
        <TextArea id="pat-conditions" label="Relevant conditions" optional value={data.patient.conditions} onChange={(v) => setPatient({ conditions: v })} />
        <TextArea id="pat-allergies" label="Allergies and intolerances" optional value={data.patient.allergies} onChange={(v) => setPatient({ allergies: v })} />
        <TextArea id="pat-meds" label="Current medications of concern" optional value={data.patient.currentMedications} onChange={(v) => setPatient({ currentMedications: v })} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="grid gap-1">
            <label className="text-sm leading-none font-medium select-none" htmlFor="pat-pregnancy">Pregnancy</label>
            <select
              id="pat-pregnancy"
              className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 py-1 text-sm"
              value={data.patient.pregnancy}
              onChange={(e) => setPatient({ pregnancy: e.target.value as AdaptationData["patient"]["pregnancy"] })}
            >
              {(["n/a", "yes", "no", "unknown"] as const).map((v) => (
                <option key={v} value={v}>{v === "n/a" ? "Not applicable" : v.charAt(0).toUpperCase() + v.slice(1)}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-1">
            <label className="text-sm leading-none font-medium select-none" htmlFor="pat-lactation">Lactation</label>
            <select
              id="pat-lactation"
              className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 py-1 text-sm"
              value={data.patient.lactation}
              onChange={(e) => setPatient({ lactation: e.target.value as AdaptationData["patient"]["lactation"] })}
            >
              {(["n/a", "yes", "no", "unknown"] as const).map((v) => (
                <option key={v} value={v}>{v === "n/a" ? "Not applicable" : v.charAt(0).toUpperCase() + v.slice(1)}</option>
              ))}
            </select>
          </div>
        </div>
        <TextArea
          id="pat-trigger"
          label="Why this adaptation or renewal is needed now"
          optional
          value={data.patient.trigger}
          onChange={(v) => setPatient({ trigger: v })}
        />
      </Section>
    </div>
  )
}
