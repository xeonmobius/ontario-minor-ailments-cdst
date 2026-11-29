"use client"

import type { MedsCheckData, MedsCheckFlag, MedsCheckYesNo } from "@/types"
import {
  MEDSCHECK_CHARACTERISTICS,
  MEDSCHECK_CHECKLIST,
  MEDSCHECK_ISSUE_TYPES,
  MEDSCHECK_SOURCES,
  type MedsCheckOption,
} from "@/lib/medscheck/field-maps"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Field, Section, TextArea, selectClass } from "./fields"

interface StepProps {
  data: MedsCheckData
  onChange: (next: MedsCheckData) => void
}

const idFor = (text: string) => `mc-${text.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`

/** A set of ministry checkboxes. Each starts unticked; a "specify" box opens only when ticked. */
function CheckboxGroups({
  title,
  options,
  flags,
  onChange,
}: {
  title: string
  options: readonly MedsCheckOption[]
  flags: MedsCheckFlag[]
  onChange: (flags: MedsCheckFlag[]) => void
}) {
  const update = (key: string, next: MedsCheckFlag) => onChange(flags.map((f) => (f.key === key ? next : f)))
  return (
    <Section title={title}>
      <ul className="flex flex-col gap-2">
        {options.map((option) => {
          const flag = flags.find((f) => f.key === option.key)
          const id = idFor(`${title}-${option.key}`)
          const ticked = flag?.answer === "yes"
          return (
            <li key={option.key} className="flex flex-col gap-2 rounded-lg border p-3">
              <div className="flex items-start gap-2">
                <Checkbox id={id} checked={ticked} onCheckedChange={(c) => update(option.key, { key: option.key, answer: c === true ? "yes" : null, detail: flag?.detail ?? "" })} />
                <Label htmlFor={id} className="font-normal leading-snug">
                  {option.label}
                </Label>
              </div>
              {ticked ? (
                <Field
                  id={`${id}-detail`}
                  label="Specify"
                  optional
                  value={flag?.detail ?? ""}
                  onChange={(v) => update(option.key, { key: option.key, answer: "yes", detail: v })}
                />
              ) : null}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

function YesNoDetail({
  id,
  label,
  flag,
  detailLabel,
  onChange,
}: {
  id: string
  label: string
  flag: MedsCheckFlag
  detailLabel: string
  onChange: (next: MedsCheckFlag) => void
}) {
  const answer = (a: MedsCheckYesNo | null) => onChange({ key: flag.key, answer: a, detail: a === "yes" ? flag.detail : "" })
  return (
    <li className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_auto_auto_1fr] sm:items-center">
      <span className="text-sm">{label}</span>
      <span className="flex items-center gap-2">
        <Checkbox id={`${id}-yes`} checked={flag.answer === "yes"} onCheckedChange={(c) => answer(c === true ? "yes" : null)} />
        <Label htmlFor={`${id}-yes`} className="font-normal">Yes</Label>
      </span>
      <span className="flex items-center gap-2">
        <Checkbox id={`${id}-no`} checked={flag.answer === "no"} onCheckedChange={(c) => answer(c === true ? "no" : null)} />
        <Label htmlFor={`${id}-no`} className="font-normal">No</Label>
      </span>
      {flag.answer === "yes" ? (
        <Input aria-label={detailLabel} value={flag.detail} onChange={(e) => onChange({ ...flag, detail: e.target.value })} />
      ) : null}
    </li>
  )
}

export function StepReview({ data, onChange }: StepProps) {
  const setFlag = (key: keyof MedsCheckData["lifestyle"], next: MedsCheckFlag) =>
    onChange({ ...data, lifestyle: { ...data.lifestyle, [key]: next } })

  type RowKey = "discontinued" | "issues" | "followUpProviders"
  const rowsOf = (key: RowKey) => data[key] as MedsCheckData[RowKey][number][]
  const patchRow = (key: RowKey, id: string, patch: Partial<MedsCheckData[RowKey][number]>) =>
    onChange({ ...data, [key]: rowsOf(key).map((r) => (r.id === id ? { ...r, ...patch } : r)) })
  const removeRow = (key: RowKey, id: string) =>
    onChange({ ...data, [key]: rowsOf(key).filter((r) => r.id !== id) })
  const appendRow = (key: RowKey, row: MedsCheckData[RowKey][number]) =>
    onChange({ ...data, [key]: [...rowsOf(key), row] })
  const newId = () => crypto.randomUUID()

  return (
    <div className="flex flex-col gap-6">
      <Section title="Known allergies and intolerances">
        <div className="flex items-center gap-2">
          <Checkbox
            id="allergies-none"
            checked={data.noKnownAllergies}
            onCheckedChange={(c) => onChange({ ...data, noKnownAllergies: c === true, allergies: c === true ? "" : data.allergies })}
          />
          <Label htmlFor="allergies-none" className="font-normal">No known allergies or intolerances</Label>
        </div>
        <TextArea
          id="allergies"
          label="Known allergies and intolerances"
          value={data.allergies}
          disabled={data.noKnownAllergies}
          onChange={(v) => onChange({ ...data, allergies: v, noKnownAllergies: false })}
        />
      </Section>

      <Section title="Lifestyle">
        <ul className="flex flex-col gap-2">
          <YesNoDetail id="life-tobacco" label="Tobacco" flag={data.lifestyle.tobacco} detailLabel="Cigarettes per day" onChange={(f) => setFlag("tobacco", f)} />
          <li className="flex items-center gap-2 rounded-lg border p-3 text-sm">
            <Checkbox
              id="life-cessation"
              checked={data.lifestyle.smokingCessation}
              onCheckedChange={(c) => onChange({ ...data, lifestyle: { ...data.lifestyle, smokingCessation: c === true } })}
            />
            <Label htmlFor="life-cessation" className="font-normal">Smoking cessation status applies</Label>
          </li>
          <YesNoDetail id="life-drugs" label="Recreational drug use" flag={data.lifestyle.recreationalDrugs} detailLabel="Frequency" onChange={(f) => setFlag("recreationalDrugs", f)} />
          <YesNoDetail id="life-alcohol" label="Alcohol use" flag={data.lifestyle.alcohol} detailLabel="Frequency" onChange={(f) => setFlag("alcohol", f)} />
          <YesNoDetail id="life-exercise" label="Exercise regimen" flag={data.lifestyle.exercise} detailLabel="Exercise regimen" onChange={(f) => setFlag("exercise", f)} />
          <YesNoDetail id="life-other" label="Other" flag={data.lifestyle.other} detailLabel="Other (specify)" onChange={(f) => setFlag("other", f)} />
        </ul>
      </Section>

      <Section title="Why this review is being done">
        <TextArea id="comorbidities" label="Chronic conditions" value={data.comorbidities} onChange={(v) => onChange({ ...data, comorbidities: v })} />
        <TextArea
          id="clinical-need"
          label="Why are you, the pharmacist, conducting this MedsCheck service?"
          value={data.clinicalNeed}
          onChange={(v) => onChange({ ...data, clinicalNeed: v })}
        />
      </Section>

      <CheckboxGroups
        title="Patient characteristics contributing to the need for this service"
        options={MEDSCHECK_CHARACTERISTICS}
        flags={data.characteristics}
        onChange={(flags) => onChange({ ...data, characteristics: flags })}
      />
      <CheckboxGroups title="Sources consulted" options={MEDSCHECK_SOURCES} flags={data.sources} onChange={(flags) => onChange({ ...data, sources: flags })} />

      <Section title="Clinically relevant discontinued medications">
        <ul className="flex flex-col gap-2">
          {data.discontinued.map((med, index) => (
            <li key={med.id} className="grid grid-cols-1 gap-3 rounded-lg border p-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field id={`dc-${med.id}-name`} label={`Discontinued medication ${index + 1} name`} value={med.name} onChange={(v) => patchRow("discontinued", med.id, { name: v })} />
              <Field id={`dc-${med.id}-strength`} label="Strength" optional value={med.strength} onChange={(v) => patchRow("discontinued", med.id, { strength: v })} />
              <Field id={`dc-${med.id}-form`} label="Dosage form" optional value={med.dosageForm} onChange={(v) => patchRow("discontinued", med.id, { dosageForm: v })} />
              <Field id={`dc-${med.id}-dir`} label="Previous directions" optional value={med.previousDirections} onChange={(v) => patchRow("discontinued", med.id, { previousDirections: v })} />
              <Field id={`dc-${med.id}-notes`} label="Notes" optional value={med.notes} onChange={(v) => patchRow("discontinued", med.id, { notes: v })} />
              <div>
                <Button type="button" variant="ghost" size="sm" onClick={() => removeRow("discontinued", med.id)} aria-label={`Delete discontinued medication ${index + 1}`}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              appendRow("discontinued", { id: newId(), name: "", strength: "", dosageForm: "", previousDirections: "", notes: "" })
            }
          >
            Add discontinued medication
          </Button>
        </div>
      </Section>

      <Section title="Therapeutic issues identified">
        <div className="flex items-center gap-2">
          <Checkbox
            id="no-issues"
            checked={data.noTherapeuticIssues}
            onCheckedChange={(c) => onChange({ ...data, noTherapeuticIssues: c === true })}
          />
          <Label htmlFor="no-issues" className="font-normal">No therapeutic issues identified</Label>
        </div>
        {data.noTherapeuticIssues ? null : (
          <>
            <ul className="flex flex-col gap-2">
              {data.issues.map((issue, index) => (
                <li key={issue.id} className="flex flex-col gap-3 rounded-lg border p-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="grid gap-1">
                      <Label htmlFor={`issue-${issue.id}-type`}>Issue {index + 1} type</Label>
                      <select
                        id={`issue-${issue.id}-type`}
                        className={selectClass}
                        value={issue.issueType}
                        onChange={(e) => patchRow("issues", issue.id, { issueType: e.target.value })}
                      >
                        <option value="">Select the type of issue</option>
                        {MEDSCHECK_ISSUE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Field id={`issue-${issue.id}-cond`} label="Symptom or condition not addressed" value={issue.conditionNotAddressed} onChange={(v) => patchRow("issues", issue.id, { conditionNotAddressed: v })} />
                    <Field id={`issue-${issue.id}-therapy`} label="Suggested therapy" value={issue.suggestedTherapy} onChange={(v) => patchRow("issues", issue.id, { suggestedTherapy: v })} />
                    <Field id={`issue-${issue.id}-action`} label="Action taken" value={issue.actionTaken} onChange={(v) => patchRow("issues", issue.id, { actionTaken: v })} />
                  </div>
                  <div>
                    <Button type="button" variant="ghost" size="sm" onClick={() => removeRow("issues", issue.id)} aria-label={`Delete issue ${index + 1}`}>
                      Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            <div>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  appendRow("issues", { id: newId(), issueType: "", conditionNotAddressed: "", suggestedTherapy: "", actionTaken: "" })
                }
              >
                Add issue
              </Button>
            </div>
          </>
        )}
      </Section>

      <CheckboxGroups title="Checklist for completeness" options={MEDSCHECK_CHECKLIST} flags={data.checklist} onChange={(flags) => onChange({ ...data, checklist: flags })} />

      <Section title="Plan for follow-up">
        <p className="text-sm text-muted-foreground">Healthcare providers you will communicate with, beyond the notification to the primary prescriber.</p>
        <ul className="flex flex-col gap-2">
          {data.followUpProviders.map((p, index) => (
            <li key={p.id} className="grid grid-cols-1 gap-3 rounded-lg border p-3 sm:grid-cols-3">
              <Field id={`fup-${p.id}-last`} label={`Follow-up provider ${index + 1} last name`} value={p.lastName} onChange={(v) => patchRow("followUpProviders", p.id, { lastName: v })} />
              <Field id={`fup-${p.id}-first`} label="First name" value={p.firstName} onChange={(v) => patchRow("followUpProviders", p.id, { firstName: v })} />
              <Field id={`fup-${p.id}-spec`} label="Health related specialty" value={p.specialty} onChange={(v) => patchRow("followUpProviders", p.id, { specialty: v })} />
              <div>
                <Button type="button" variant="ghost" size="sm" onClick={() => removeRow("followUpProviders", p.id)} aria-label={`Delete follow-up provider ${index + 1}`}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() => appendRow("followUpProviders", { id: newId(), lastName: "", firstName: "", specialty: "" })}
          >
            Add follow-up provider
          </Button>
        </div>
      </Section>

      <Section title="Summary and goals">
        <TextArea id="summary" label="Summary of today's discussion" value={data.summary} onChange={(v) => onChange({ ...data, summary: v })} />
        <TextArea id="goals" label="Patient goals" optional value={data.patientGoals} onChange={(v) => onChange({ ...data, patientGoals: v })} />
        <TextArea id="willdo" label="What the patient will do to get there" optional value={data.whatIWillDo} onChange={(v) => onChange({ ...data, whatIWillDo: v })} />
        <TextArea id="resources" label="Resources and contacts provided" optional value={data.resources} onChange={(v) => onChange({ ...data, resources: v })} />
        <TextArea id="other-fu" label="Other follow-up planning and referrals" optional value={data.otherFollowUp} onChange={(v) => onChange({ ...data, otherFollowUp: v })} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id="review-time" label="Appointment time" optional value={data.reviewTime} onChange={(v) => onChange({ ...data, reviewTime: v })} />
        </div>
      </Section>
    </div>
  )
}
