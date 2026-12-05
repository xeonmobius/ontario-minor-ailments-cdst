"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, CheckCircle2, ClipboardCheck } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { SSA_TOOL_OPTIONS, labelFor } from "@/lib/incidents/constants"
import { recordSsaAction } from "@/lib/incidents/ssa-actions"
import { computeNextSsaDueDate, getSsaDueStatus } from "@/lib/incidents/ssa-helpers"
import { todayIsoToronto } from "@/lib/incidents/validate"
import type { SafetySelfAssessment, SsaStatus, SsaTool } from "@/types/incidents"

const SELECT_CLASS =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

export function SsaTracker({ assessments }: { assessments: SafetySelfAssessment[] }) {
  const router = useRouter()
  const today = todayIsoToronto()

  const latestCompleted = assessments.find((a) => a.status === "completed")
  const dueStatus = getSsaDueStatus(latestCompleted?.nextDueDate ?? null, today)

  const [tool, setTool] = useState<SsaTool>("ismp_mssa")
  const [status, setStatus] = useState<SsaStatus>("completed")
  const [completedDate, setCompletedDate] = useState(today)
  const [nextDueDate, setNextDueDate] = useState(() => computeNextSsaDueDate(today))
  const [externalReference, setExternalReference] = useState("")
  const [findingsSummary, setFindingsSummary] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const res = await recordSsaAction({
      tool,
      status,
      completedDate: status === "completed" ? completedDate : null,
      nextDueDate: status === "completed" ? nextDueDate : null,
      externalReference,
      findingsSummary,
    })
    setSaving(false)
    if (!res.ok) {
      setError(res.error ?? "Failed to record assessment.")
      return
    }
    setExternalReference("")
    setFindingsSummary("")
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <Alert variant={dueStatus === "overdue" ? "destructive" : "default"}>
        {dueStatus === "up_to_date" ? (
          <CheckCircle2 className="size-4" />
        ) : dueStatus === "overdue" || dueStatus === "due_soon" ? (
          <AlertTriangle className="size-4" />
        ) : (
          <ClipboardCheck className="size-4" />
        )}
        <AlertTitle>
          {dueStatus === "up_to_date" && "Biennial Safety Self-Assessment is up to date"}
          {dueStatus === "due_soon" && "Biennial Safety Self-Assessment is due within 60 days"}
          {dueStatus === "overdue" && "Biennial Safety Self-Assessment is overdue"}
          {dueStatus === "not_recorded" && "No completed Safety Self-Assessment recorded"}
        </AlertTitle>
        <AlertDescription>
          {latestCompleted?.nextDueDate
            ? `Latest: ${labelFor(SSA_TOOL_OPTIONS, latestCompleted.tool)} completed ${latestCompleted.completedDate}. Next due: ${latestCompleted.nextDueDate}.`
            : "OCP AIMS requires completing an ISMP Canada MSSA or Pharmapod PSSA every 2 years."}
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Record Safety Self-Assessment</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ssa-tool">Assessment tool</Label>
                <select
                  id="ssa-tool"
                  value={tool}
                  onChange={(e) => setTool(e.target.value as SsaTool)}
                  className={SELECT_CLASS}
                >
                  {SSA_TOOL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ssa-status">Status</Label>
                <select
                  id="ssa-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as SsaStatus)}
                  className={SELECT_CLASS}
                >
                  <option value="completed">Completed</option>
                  <option value="in_progress">In progress</option>
                </select>
              </div>

              {status === "completed" ? (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="ssa-completed">Completion date</Label>
                    <Input
                      id="ssa-completed"
                      type="date"
                      value={completedDate}
                      onChange={(e) => {
                        setCompletedDate(e.target.value)
                        setNextDueDate(computeNextSsaDueDate(e.target.value))
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ssa-next-due">Next due date (+2 years)</Label>
                    <Input
                      id="ssa-next-due"
                      type="date"
                      value={nextDueDate}
                      onChange={(e) => setNextDueDate(e.target.value)}
                    />
                  </div>
                </>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ssa-ref">External confirmation / reference ID (optional)</Label>
              <Input
                id="ssa-ref"
                value={externalReference}
                onChange={(e) => setExternalReference(e.target.value)}
                placeholder="ISMP MSSA or Pharmapod submission reference"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ssa-findings">Key findings &amp; improvement opportunities</Label>
              <Textarea
                id="ssa-findings"
                rows={3}
                value={findingsSummary}
                onChange={(e) => setFindingsSummary(e.target.value)}
                placeholder="Summarize priority gaps identified during the self-assessment..."
              />
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Record Assessment"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold tracking-tight">Assessment History</h2>
        {assessments.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No assessments recorded yet.
            </CardContent>
          </Card>
        ) : (
          assessments.map((item) => (
            <Card key={item.id}>
              <CardContent className="space-y-1.5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{labelFor(SSA_TOOL_OPTIONS, item.tool)}</span>
                  <Badge variant={item.status === "completed" ? "default" : "secondary"}>
                    {item.status === "completed" ? "Completed" : "In progress"}
                  </Badge>
                  {item.completedDate ? (
                    <span className="text-xs text-muted-foreground">
                      Completed {item.completedDate}
                    </span>
                  ) : null}
                  {item.nextDueDate ? (
                    <span className="text-xs text-muted-foreground">
                      · Next due {item.nextDueDate}
                    </span>
                  ) : null}
                </div>
                {item.findingsSummary ? (
                  <p className="text-sm text-muted-foreground">{item.findingsSummary}</p>
                ) : null}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
