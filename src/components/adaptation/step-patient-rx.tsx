"use client"

import type { AdaptationData, AdaptationRxSource } from "@/types"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Field, Section, TextArea, selectClass } from "./fields"

const SOURCES: { value: AdaptationRxSource; label: string }[] = [
  { value: "in_hand", label: "Original prescription in hand" },
  { value: "pharmacy_copy", label: "Copy from dispensing pharmacy" },
  { value: "verbal_confirmation", label: "Verbal confirmation from pharmacy" },
  { value: "medical_record", label: "Access to medical record" },
]

export function StepPatientRx({
  data,
  onChange,
}: {
  data: AdaptationData
  onChange: (next: AdaptationData) => void
}) {
  const setPatient = (patch: Partial<AdaptationData["patient"]>) =>
    onChange({ ...data, patient: { ...data.patient, ...patch } })

  const setOriginal = (patch: Partial<AdaptationData["original"]>) => {
    const nextOriginal = { ...data.original, ...patch }
    // Keep prescriber notification in sync automatically unless the pharmacist
    // already entered a different recipient on step 2.
    const nextNotification = { ...data.notification }
    if (
      patch.prescriberName !== undefined &&
      (data.notification.prescriberName === "" ||
        data.notification.prescriberName === data.original.prescriberName)
    ) {
      nextNotification.prescriberName = patch.prescriberName
    }
    if (
      patch.prescriberContact !== undefined &&
      (data.notification.prescriberContact === "" ||
        data.notification.prescriberContact === data.original.prescriberContact)
    ) {
      nextNotification.prescriberContact = patch.prescriberContact
    }
    onChange({
      ...data,
      original: nextOriginal,
      notification: nextNotification,
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <Section title="Patient">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            id="pat-name"
            label="Patient's name"
            value={data.patient.name}
            onChange={(v) => setPatient({ name: v })}
          />
          <Field
            id="pat-address"
            label="Patient's address"
            value={data.patient.address}
            onChange={(v) => setPatient({ address: v })}
          />
        </div>
      </Section>

      <Section title="Original prescription">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            id="orig-drug"
            label="Drug name & strength"
            value={data.original.drugName}
            onChange={(v) => setOriginal({ drugName: v })}
          />
          <Field
            id="orig-written"
            label="Date written"
            type="date"
            value={data.original.dateWritten}
            onChange={(v) => setOriginal({ dateWritten: v })}
          />
          <Field
            id="orig-presc-name"
            label="Original prescriber"
            value={data.original.prescriberName}
            onChange={(v) => setOriginal({ prescriberName: v })}
          />
          <Field
            id="orig-presc-contact"
            label="Prescriber phone or fax"
            value={data.original.prescriberContact}
            onChange={(v) => setOriginal({ prescriberContact: v })}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="grid gap-1">
            <label className="text-sm leading-none font-medium select-none" htmlFor="orig-source">
              How you have the Rx
            </label>
            <select
              id="orig-source"
              className={selectClass}
              value={data.original.source ?? ""}
              onChange={(e) =>
                setOriginal({ source: (e.target.value || null) as AdaptationRxSource | null })
              }
            >
              <option value="">Select one</option>
              {SOURCES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <div className="flex w-full items-center gap-2 rounded-lg border px-3 py-2">
              <Checkbox
                id="cs-checkbox"
                checked={data.original.isControlledSubstance}
                onCheckedChange={(checked) =>
                  setOriginal({ isControlledSubstance: checked === true })
                }
              />
              <Label htmlFor="cs-checkbox" className="font-normal leading-snug">
                Controlled substance
              </Label>
            </div>
          </div>
        </div>

        {data.original.isControlledSubstance ? (
          <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-3">
            <div className="max-w-xs">
              <Field
                id="orig-received"
                label="Date pharmacy received Rx"
                type="date"
                value={data.original.dateReceived}
                onChange={(v) => setOriginal({ dateReceived: v })}
              />
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              OCP rules for controlled substances: route cannot be adapted, and renewals are only permitted within 2 years of receipt.
            </p>
          </div>
        ) : null}
      </Section>

      <details className="rounded-lg border border-border px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium text-muted-foreground select-none hover:text-foreground">
          Additional details (optional)
        </summary>
        <div className="mt-4 flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field id="orig-strength" label="Strength" optional value={data.original.strength} onChange={(v) => setOriginal({ strength: v })} />
            <Field id="orig-form" label="Dosage form" optional value={data.original.dosageForm} onChange={(v) => setOriginal({ dosageForm: v })} />
            <Field id="orig-dose" label="Dose" optional value={data.original.dose} onChange={(v) => setOriginal({ dose: v })} />
            <Field id="orig-freq" label="Frequency" optional value={data.original.frequency} onChange={(v) => setOriginal({ frequency: v })} />
            <Field id="orig-route" label="Route" optional value={data.original.route} onChange={(v) => setOriginal({ route: v })} />
            <Field
              id="orig-qty"
              label="Original quantity"
              optional
              type="number"
              value={data.original.originalQuantity ? String(data.original.originalQuantity) : ""}
              onChange={(v) => setOriginal({ originalQuantity: Number(v) || 0 })}
            />
            <Field
              id="orig-refills"
              label="Authorized refills"
              optional
              type="number"
              value={data.original.refills ? String(data.original.refills) : ""}
              onChange={(v) => setOriginal({ refills: Number(v) || 0 })}
            />
            <Field id="pat-city" label="Patient city" optional value={data.patient.city} onChange={(v) => setPatient({ city: v })} />
            <Field id="pat-postal" label="Postal code" optional value={data.patient.postalCode} onChange={(v) => setPatient({ postalCode: v })} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextArea id="pat-conditions" label="Relevant conditions" optional value={data.patient.conditions} onChange={(v) => setPatient({ conditions: v })} />
            <TextArea id="pat-allergies" label="Allergies" optional value={data.patient.allergies} onChange={(v) => setPatient({ allergies: v })} />
          </div>
        </div>
      </details>
    </div>
  )
}
