"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

export function Field({
  id,
  label,
  value,
  onChange,
  type = "text",
  optional,
  disabled,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  optional?: boolean
  disabled?: boolean
}) {
  return (
    <div className="grid gap-1">
      <Label htmlFor={id}>
        {label}
        {optional ? <span className="font-normal text-muted-foreground"> (optional)</span> : null}
      </Label>
      <Input id={id} type={type} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

export function TextArea({
  id,
  label,
  value,
  onChange,
  optional,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  optional?: boolean
}) {
  return (
    <div className="grid gap-1">
      <Label htmlFor={id}>
        {label}
        {optional ? <span className="font-normal text-muted-foreground"> (optional)</span> : null}
      </Label>
      <Textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

export const selectClass =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
      {children}
    </section>
  )
}
