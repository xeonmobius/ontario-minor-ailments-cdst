"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, CheckCircle2, Plus } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { createCqiPlanAction, updateCqiPlanStatusAction } from "@/lib/incidents/cqi-actions"
import { CQI_PLAN_STATUS_OPTIONS, labelFor } from "@/lib/incidents/constants"
import { todayIsoToronto } from "@/lib/incidents/validate"
import type {
  CqiActionPlan,
  CqiPlanStatus,
  IncidentRecord,
  PharmacyMemberOption,
} from "@/types/incidents"

const SELECT_CLASS =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

export function CqiPlanManager({
  plans,
  members,
  incidents,
}: {
  plans: CqiActionPlan[]
  members: PharmacyMemberOption[]
  incidents: IncidentRecord[]
}) {
  const router = useRouter()
  const today = todayIsoToronto()

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [rootCauseSummary, setRootCauseSummary] = useState("")
  const [assignedTo, setAssignedTo] = useState("")
  const [dueDate, setDueDate] = useState("")
  const [selectedIncidents, setSelectedIncidents] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const memberNameById = new Map(members.map((m) => [m.userId, m.fullName]))

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const res = await createCqiPlanAction({
      title,
      description,
      rootCauseSummary,
      assignedTo: assignedTo || null,
      dueDate: dueDate || null,
      status: "open",
      verificationNotes: "",
      linkedSsaId: null,
      linkedIncidentIds: selectedIncidents,
    })
    setSaving(false)
    if (!res.ok) {
      setError(res.error ?? "Failed to create plan.")
      return
    }
    setTitle("")
    setDescription("")
    setRootCauseSummary("")
    setAssignedTo("")
    setDueDate("")
    setSelectedIncidents([])
    router.refresh()
  }

  async function handleStatusChange(planId: string, nextStatus: CqiPlanStatus) {
    await updateCqiPlanStatusAction(planId, nextStatus)
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Create CQI Action Plan</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            {error ? (
              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="cqi-title">Action plan title</Label>
                <Input
                  id="cqi-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Separate look-alike strengths on shelf with tall-man labels"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cqi-assignee">Assign to</Label>
                <select
                  id="cqi-assignee"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.fullName} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cqi-due">Target due date</Label>
                <Input
                  id="cqi-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cqi-root">Root cause summary</Label>
              <Textarea
                id="cqi-root"
                rows={2}
                value={rootCauseSummary}
                onChange={(e) => setRootCauseSummary(e.target.value)}
                placeholder="System or workflow cause identified..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cqi-desc">Action steps &amp; verification criteria</Label>
              <Textarea
                id="cqi-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Concrete steps and how effectiveness will be checked..."
              />
            </div>

            {incidents.length > 0 ? (
              <div className="space-y-1.5">
                <Label>Link to recorded events (optional)</Label>
                <div className="max-h-32 space-y-1 overflow-y-auto rounded-lg border p-2.5 text-sm">
                  {incidents.slice(0, 15).map((inc) => (
                    <label key={inc.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedIncidents.includes(inc.id)}
                        onChange={() =>
                          setSelectedIncidents((prev) =>
                            prev.includes(inc.id)
                              ? prev.filter((id) => id !== inc.id)
                              : [...prev, inc.id],
                          )
                        }
                      />
                      <span className="truncate">
                        {inc.incidentDate} · {inc.eventKind === "incident" ? "Incident" : "Near Miss"} ·{" "}
                        {inc.medications.map((m) => m.drugName).join(", ")}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ) : null}

            <Button type="submit" disabled={saving}>
              <Plus className="size-4" />
              {saving ? "Creating..." : "Create Action Plan"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold tracking-tight">Action Plans ({plans.length})</h2>
        {plans.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No CQI action plans created yet.
            </CardContent>
          </Card>
        ) : (
          plans.map((plan) => {
            const isOverdue =
              Boolean(plan.dueDate) &&
              plan.dueDate! < today &&
              plan.status !== "completed" &&
              plan.status !== "verified"

            return (
              <Card key={plan.id}>
                <CardContent className="flex flex-wrap items-start justify-between gap-4 py-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{plan.title}</span>
                      <Badge variant="outline">{labelFor(CQI_PLAN_STATUS_OPTIONS, plan.status)}</Badge>
                      {isOverdue ? (
                        <Badge variant="destructive" className="gap-1">
                          <AlertCircle className="size-3" />
                          Overdue
                        </Badge>
                      ) : null}
                      {plan.status === "verified" ? (
                        <Badge variant="secondary" className="gap-1">
                          <CheckCircle2 className="size-3" />
                          Verified
                        </Badge>
                      ) : null}
                    </div>
                    {plan.description ? (
                      <p className="text-sm text-muted-foreground">{plan.description}</p>
                    ) : null}
                    <p className="text-xs text-muted-foreground">
                      Assignee:{" "}
                      {plan.assignedTo ? memberNameById.get(plan.assignedTo) ?? "Team member" : "Unassigned"}
                      {plan.dueDate ? ` · Due ${plan.dueDate}` : ""}
                      {plan.linkedIncidentIds.length > 0
                        ? ` · ${plan.linkedIncidentIds.length} linked event(s)`
                        : ""}
                    </p>
                  </div>

                  <select
                    aria-label={`Status for ${plan.title}`}
                    value={plan.status}
                    onChange={(e) => handleStatusChange(plan.id, e.target.value as CqiPlanStatus)}
                    className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                  >
                    {CQI_PLAN_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}
