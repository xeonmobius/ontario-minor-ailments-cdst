"use client"

import { useState } from "react"
import { TriangleAlert } from "lucide-react"
import type { MedsCheckData, MedsCheckMedType, MedsCheckYesNo } from "@/types"
import { newMedication } from "@/lib/medscheck/defaults"
import { parseMedicationPaste } from "@/lib/medscheck/parse-medication-paste"
import { eligibilityWarning } from "@/lib/medscheck/validate"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

interface StepProps {
  data: MedsCheckData
  onChange: (next: MedsCheckData) => void
}

const TYPE_OPTIONS: { value: MedsCheckMedType; label: string }[] = [
  { value: "rx", label: "Prescription" },
  { value: "otc", label: "Over the counter" },
  { value: "nhp", label: "Natural health product" },
]

const ADHERENCE_OPTIONS: { value: MedsCheckYesNo; label: string }[] = [
  { value: "yes", label: "Yes, there is an adherence issue" },
  { value: "no", label: "No adherence issue" },
]

const selectClass =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

function MedicationRow({
  med,
  index,
  onChange,
  onDelete,
}: {
  med: MedsCheckData["medications"][number]
  index: number
  onChange: (next: MedsCheckData["medications"][number]) => void
  onDelete: () => void
}) {
  const n = index + 1
  const field = (key: keyof typeof med, value: string) => onChange({ ...med, [key]: value })
  const id = (key: string) => `med-${med.id}-${key}`
  return (
    <li className="rounded-lg border p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold">Medication {n}</span>
        <Button type="button" variant="ghost" size="sm" onClick={onDelete} aria-label={`Delete row ${n}`}>
          Delete
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <LabeledInput id={id("name")} label="Name" value={med.name} onChange={(v) => field("name", v)} />
        <LabeledInput id={id("strength")} label="Strength" value={med.strength} onChange={(v) => field("strength", v)} />
        <LabeledInput id={id("dosageForm")} label="Dosage form" value={med.dosageForm} onChange={(v) => field("dosageForm", v)} />
        <LabeledInput id={id("directions")} label="Directions" value={med.directions} onChange={(v) => field("directions", v)} />
        <LabeledInput id={id("indication")} label="Indication (why it is taken)" value={med.indication} onChange={(v) => field("indication", v)} />
        <div className="grid gap-1">
          <Label htmlFor={id("type")}>Type</Label>
          <select
            id={id("type")}
            className={selectClass}
            value={med.type ?? ""}
            onChange={(e) => onChange({ ...med, type: (e.target.value || null) as MedsCheckMedType | null })}
          >
            <option value="">Not set</option>
            {TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1">
          <Label htmlFor={id("adherence")}>Adherence issue</Label>
          <select
            id={id("adherence")}
            className={selectClass}
            value={med.adherenceIssue ?? ""}
            onChange={(e) => onChange({ ...med, adherenceIssue: (e.target.value || null) as MedsCheckYesNo | null })}
          >
            <option value="">Not set</option>
            {ADHERENCE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <LabeledInput id={id("patientComments")} label="Patient comments" value={med.patientComments} onChange={(v) => field("patientComments", v)} />
        <LabeledInput id={id("pharmacistNotes")} label="Pharmacist notes" value={med.pharmacistNotes} onChange={(v) => field("pharmacistNotes", v)} />
        <LabeledInput id={id("recordComments")} label="Comments for the patient's record" value={med.recordComments} onChange={(v) => field("recordComments", v)} />
      </div>
    </li>
  )
}

function LabeledInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="grid gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

export function StepMedications({ data, onChange }: StepProps) {
  const [paste, setPaste] = useState("")
  const [draft, setDraft] = useState(() => ({ name: "", strength: "", dosageForm: "", directions: "" }))
  const warning = eligibilityWarning(data)

  const addPasted = () => {
    const rows = parseMedicationPaste(paste)
    if (rows.length === 0) return
    onChange({ ...data, medications: [...data.medications, ...rows] })
    setPaste("")
  }

  const addDraft = () => {
    if (!draft.name.trim()) return
    onChange({ ...data, medications: [...data.medications, { ...newMedication(), ...draft, name: draft.name.trim() }] })
    setDraft({ name: "", strength: "", dosageForm: "", directions: "" })
  }

  const onDraftKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault()
      addDraft()
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold">Medications</h2>
        <p className="text-sm text-muted-foreground">
          Prescription, over-the-counter and natural health products. Each row prints on the Worksheet and the Personal
          Medication Record.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <Label htmlFor="medscheck-paste">Paste from the pharmacy system</Label>
        <Textarea
          id="medscheck-paste"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          placeholder="One medication per line, or tab-separated: name, strength, dosage form, directions"
        />
        <div>
          <Button type="button" variant="outline" onClick={addPasted}>
            Add pasted rows
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <Label htmlFor="medscheck-new-name">New medication name</Label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {(
            [
              ["name", "New medication name", "medscheck-new-name"],
              ["strength", "Strength", "medscheck-new-strength"],
              ["dosageForm", "Dosage form", "medscheck-new-form"],
              ["directions", "New medication directions", "medscheck-new-directions"],
            ] as const
          ).map(([key, label, id]) => (
            <Input
              key={key}
              id={id}
              aria-label={label}
              value={draft[key]}
              placeholder={label.replace("New medication ", "")}
              onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
              onKeyDown={onDraftKeyDown}
            />
          ))}
          <Button type="button" variant="outline" onClick={addDraft}>
            Add medication
          </Button>
        </div>
      </section>

      {data.medications.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {data.medications.map((med, index) => (
            <MedicationRow
              key={med.id}
              med={med}
              index={index}
              onChange={(next) =>
                onChange({ ...data, medications: data.medications.map((m) => (m.id === med.id ? next : m)) })
              }
              onDelete={() => onChange({ ...data, medications: data.medications.filter((m) => m.id !== med.id) })}
            />
          ))}
        </ul>
      ) : null}

      {warning ? (
        <Alert>
          <TriangleAlert aria-hidden="true" />
          <AlertDescription className="flex flex-col gap-2">
            <span>{warning} Continue only if this patient qualifies on your clinical judgement.</span>
            <div className="flex items-center gap-2">
              <Checkbox
                id="medscheck-eligibility"
                checked={data.eligibilityConfirmed}
                onCheckedChange={(checked) => onChange({ ...data, eligibilityConfirmed: checked === true })}
              />
              <Label htmlFor="medscheck-eligibility" className="font-normal">
                I confirm this patient qualifies
              </Label>
            </div>
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  )
}
