"use client"

import type { AdaptationData } from "@/types"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"

export function StepControlled({ data, onChange }: { data: AdaptationData; onChange: (next: AdaptationData) => void }) {
  const id = "cs-checkbox"
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Controlled substances carry extra rules under the College&apos;s guideline and federal regulations.
      </p>
      <div className="flex items-start gap-2 rounded-lg border p-3">
        <Checkbox
          id={id}
          checked={data.original.isControlledSubstance}
          onCheckedChange={(checked) => onChange({ ...data, original: { ...data.original, isControlledSubstance: checked === true } })}
        />
        <Label htmlFor={id} className="font-normal leading-snug">
          This drug is a controlled substance (narcotic, controlled drug, or targeted substance)
        </Label>
      </div>
      {data.original.isControlledSubstance ? (
        <ul className="list-disc pl-5 text-sm text-muted-foreground">
          <li>A route adaptation is prohibited for controlled substances.</li>
          <li>A renewal is only possible within 2 years of the day the pharmacy received the prescription.</li>
          <li>Additional federal restrictions may apply; verify before generating.</li>
        </ul>
      ) : null}
    </div>
  )
}
