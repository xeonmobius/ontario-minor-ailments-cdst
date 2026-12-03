"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Download } from "lucide-react"
import type { AuditCategory } from "@/lib/audit-actions"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface AuditActorOption {
  id: string
  name: string
}

export interface AuditFiltersProps {
  actors: AuditActorOption[]
  initialCategory: AuditCategory
  initialActor?: string
  initialFrom?: string
  initialTo?: string
  exportHref: string
}

const CATEGORY_OPTIONS: { value: AuditCategory; label: string }[] = [
  { value: "all", label: "All events" },
  { value: "auth", label: "Sign-in & Security" },
  { value: "clinical", label: "Clinical" },
  { value: "team", label: "Team & Profile" },
  { value: "pharmacy", label: "Pharmacy" },
]

export function AuditFilters({
  actors,
  initialCategory,
  initialActor = "",
  initialFrom = "",
  initialTo = "",
  exportHref,
}: AuditFiltersProps) {
  const router = useRouter()
  const [category, setCategory] = useState<AuditCategory>(initialCategory)
  const [actor, setActor] = useState(initialActor)
  const [fromDate, setFromDate] = useState(initialFrom)
  const [toDate, setToDate] = useState(initialTo)

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const params = new URLSearchParams()
    if (category && category !== "all") params.set("category", category)
    if (actor) params.set("actor", actor)
    if (fromDate) params.set("from", fromDate)
    if (toDate) params.set("to", toDate)
    const qs = params.toString()
    router.push(qs ? `/settings/audit?${qs}` : "/settings/audit")
  }

  function handleReset() {
    setCategory("all")
    setActor("")
    setFromDate("")
    setToDate("")
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3"
    >
      <div className="min-w-[160px] space-y-1">
        <Label htmlFor="audit-category">Category</Label>
        <select
          id="audit-category"
          name="category"
          value={category}
          onChange={(e) => setCategory(e.target.value as AuditCategory)}
          className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {CATEGORY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-[180px] space-y-1">
        <Label htmlFor="audit-actor">Team member</Label>
        <select
          id="audit-actor"
          name="actor"
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">All team members</option>
          {actors.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <Label htmlFor="audit-from">From</Label>
        <Input
          id="audit-from"
          name="from"
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="w-auto"
        />
      </div>

      <div className="space-y-1">
        <Label htmlFor="audit-to">To</Label>
        <Input
          id="audit-to"
          name="to"
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="w-auto"
        />
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit" size="sm">
          Apply
        </Button>
        <Link
          href="/settings/audit"
          onClick={handleReset}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Clear
        </Link>
      </div>

      <div className="ml-auto">
        <a
          href={exportHref}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <Download className="size-3.5" aria-hidden="true" />
          Export CSV
        </a>
      </div>
    </form>
  )
}
