"use client"

import type { AdaptationData, AdaptationRxSource } from "@/types"
import { eligibilityNote } from "@/lib/adaptation/validate"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Info } from "lucide-react"
import { Field, Section } from "./fields"

const SOURCES: { value: AdaptationRxSource; label: string }[] = [
  { value: "in_hand", label: "I have the original prescription in hand" },
  { value: "pharmacy_copy", label: "I have a copy from the dispensing pharmacy" },
  { value: "verbal_confirmation", label: "A pharmacist at the dispensing pharmacy confirmed it verbally" },
  { value: "medical_record", label: "I have access to the medical record containing it" },
]

const selectClass =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

export function StepOriginal({ data, onChange }: { data: AdaptationData; onChange: (next: AdaptationData) => void }) {
  const setOriginal = (patch: Partial<AdaptationData["original"]>) =>
    onChange({ ...data, original: { ...data.original, ...patch } })
  const note = eligibilityNote(data)
  return (
    <div className="flex flex-col gap-6">
      {note ? (
        <Alert>
          <Info aria-hidden="true" />
          <AlertDescription>{note}</AlertDescription>
        </Alert>
      ) : null}
      <Section title="Original prescription">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id="orig-drug" label="Drug name" value={data.original.drugName} onChange={(v) => setOriginal({ drugName: v })} />
          <Field id="orig-strength" label="Strength" optional value={data.original.strength} onChange={(v) => setOriginal({ strength: v })} />
          <Field id="orig-form" label="Dosage form" optional value={data.original.dosageForm} onChange={(v) => setOriginal({ dosageForm: v })} />
          <Field id="orig-dose" label="Dose" optional value={data.original.dose} onChange={(v) => setOriginal({ dose: v })} />
          <Field id="orig-freq" label="Frequency (regimen)" optional value={data.original.frequency} onChange={(v) => setOriginal({ frequency: v })} />
          <Field id="orig-route" label="Route" optional value={data.original.route} onChange={(v) => setOriginal({ route: v })} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id="orig-presc-name" label="Original prescriber's name" value={data.original.prescriberName} onChange={(v) => setOriginal({ prescriberName: v })} />
          <Field id="orig-presc-contact" label="Prescriber phone or fax" value={data.original.prescriberContact} onChange={(v) => setOriginal({ prescriberContact: v })} />
          <Field id="orig-written" label="Date the prescription was written" type="date" value={data.original.dateWritten} onChange={(v) => setOriginal({ dateWritten: v })} />
          <Field id="orig-received" label="Date the pharmacy received it" type="date" value={data.original.dateReceived} onChange={(v) => setOriginal({ dateReceived: v })} />
          <Field
            id="orig-qty"
            label="Original quantity"
            type="number"
            value={String(data.original.originalQuantity)}
            onChange={(v) => setOriginal({ originalQuantity: Number(v) || 0 })}
          />
          <Field
            id="orig-refills"
            label="Authorized refills"
            type="number"
            value={String(data.original.refills)}
            onChange={(v) => setOriginal({ refills: Number(v) || 0 })}
          />
        </div>
        <div className="grid gap-1">
          <label className="text-sm leading-none font-medium select-none" htmlFor="orig-source">
            How you have the original prescription
          </label>
          <select
            id="orig-source"
            className={selectClass}
            value={data.original.source ?? ""}
            onChange={(e) => setOriginal({ source: (e.target.value || null) as AdaptationRxSource | null })}
          >
            <option value="">Select one</option>
            {SOURCES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </Section>
    </div>
  )
}
