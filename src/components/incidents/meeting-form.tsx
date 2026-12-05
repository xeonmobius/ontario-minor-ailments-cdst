"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Download, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { CqiMeetingPdf } from "@/components/incidents/meeting-pdf"
import { createCqiMeetingAction } from "@/lib/incidents/meeting-actions"
import { todayIsoToronto } from "@/lib/incidents/validate"
import { downloadPdf } from "@/lib/pdf-helpers"
import type {
  CqiMeeting,
  CqiMeetingActionItem,
  CqiMeetingAttendee,
  IncidentRecord,
  PharmacyMemberOption,
} from "@/types/incidents"

function defaultQuarter(): string {
  const now = new Date()
  const q = Math.floor(now.getUTCMonth() / 3) + 1
  return `${now.getUTCFullYear()}-Q${q}`
}

export function CqiMeetingForm({
  existing,
  pharmacyName,
  members,
  incidents,
  openPlansCount = 0,
  latestSsaLabel,
}: {
  existing?: CqiMeeting
  pharmacyName: string
  members: PharmacyMemberOption[]
  incidents: IncidentRecord[]
  openPlansCount?: number
  latestSsaLabel?: string
}) {
  const router = useRouter()

  const [meetingDate, setMeetingDate] = useState(existing?.meetingDate ?? todayIsoToronto())
  const [quarter, setQuarter] = useState(existing?.quarter ?? defaultQuarter())
  const [noteTaker, setNoteTaker] = useState(existing?.agendaSections.noteTaker ?? "")
  const [attendees, setAttendees] = useState<CqiMeetingAttendee[]>(
    existing?.attendees ??
      members.map((m) => ({ userId: m.userId, name: m.fullName, role: m.role })),
  )
  const [guestName, setGuestName] = useState("")
  const [guestRole, setGuestRole] = useState("Relief Pharmacist")
  const [previousFollowUpNotes, setPreviousFollowUpNotes] = useState(
    existing?.agendaSections.previousFollowUpNotes ?? "",
  )
  const [successesAndSafetyTips, setSuccessesAndSafetyTips] = useState(
    existing?.agendaSections.successesAndSafetyTips ?? "",
  )
  const [reviewedIncidentIds, setReviewedIncidentIds] = useState<string[]>(
    existing?.reviewedIncidentIds ?? [],
  )
  const [notes, setNotes] = useState(existing?.notes ?? "")
  const [actionItems, setActionItems] = useState<CqiMeetingActionItem[]>(
    existing?.actionItems ?? [{ description: "", ownerName: "", dueDate: "" }],
  )
  const [sharedWithTeam, setSharedWithTeam] = useState(
    existing?.agendaSections.sharedWithTeam ?? false,
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)

    const cleanedActions = actionItems.filter((a) => a.description.trim().length > 0)
    const res = await createCqiMeetingAction({
      meetingDate,
      quarter,
      attendees,
      notes,
      actionItems: cleanedActions,
      agendaSections: {
        noteTaker,
        previousFollowUpNotes,
        successesAndSafetyTips,
        sharedWithTeam,
      },
      reviewedIncidentIds,
    })

    setSaving(false)
    if (!res.ok) {
      setError(res.error ?? "Failed to save meeting.")
      return
    }
    router.push(`/incidents/meetings/${res.id}`)
    router.refresh()
  }

  async function handleDownloadPdf() {
    if (!existing) return
    const reviewed = incidents.filter((inc) => existing.reviewedIncidentIds.includes(inc.id))
    await downloadPdf(
      <CqiMeetingPdf
        meeting={existing}
        pharmacyName={pharmacyName}
        reviewedIncidents={reviewed}
      />,
      `cqi-meeting-${existing.quarter}.pdf`,
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">
            {existing ? `CQI Meeting — ${existing.quarter}` : "Record Quarterly CQI Meeting"}
          </h1>
          <p className="text-sm text-muted-foreground">
            OCP AIMS quarterly agenda: prior follow-ups, safety wins, event review, and action plans.
          </p>
        </div>

        {existing ? (
          <Button type="button" variant="outline" onClick={handleDownloadPdf}>
            <Download className="size-4" />
            Download PDF Summary
          </Button>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Meeting Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="meeting-quarter">Quarter</Label>
            <Input
              id="meeting-quarter"
              value={quarter}
              onChange={(e) => setQuarter(e.target.value)}
              placeholder="2026-Q4"
              disabled={Boolean(existing)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="meeting-date">Meeting date</Label>
            <Input
              id="meeting-date"
              type="date"
              value={meetingDate}
              onChange={(e) => setMeetingDate(e.target.value)}
              disabled={Boolean(existing)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="meeting-notetaker">Note taker</Label>
            <Input
              id="meeting-notetaker"
              value={noteTaker}
              onChange={(e) => setNoteTaker(e.target.value)}
              placeholder="Name of minute taker"
              disabled={Boolean(existing)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Attendees</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {attendees.map((att, idx) => (
              <span
                key={`${att.name}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-3 py-1 text-xs"
              >
                {att.name} ({att.role})
                {!existing ? (
                  <button
                    type="button"
                    aria-label={`Remove ${att.name}`}
                    onClick={() => setAttendees(attendees.filter((_, i) => i !== idx))}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    ×
                  </button>
                ) : null}
              </span>
            ))}
          </div>

          {!existing ? (
            <div className="flex flex-wrap gap-2">
              <Input
                aria-label="Add attendee name"
                placeholder="Add staff or relief name"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="max-w-xs"
              />
              <Input
                aria-label="Add attendee role"
                placeholder="Role"
                value={guestRole}
                onChange={(e) => setGuestRole(e.target.value)}
                className="max-w-44"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!guestName.trim()) return
                  setAttendees([...attendees, { name: guestName.trim(), role: guestRole.trim() || "Staff" }])
                  setGuestName("")
                }}
              >
                <Plus className="size-4" />
                Add
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Prior Follow-Ups &amp; Safety Wins</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!existing && (openPlansCount > 0 || latestSsaLabel) ? (
            <div className="rounded-lg border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              Current status: <strong>{openPlansCount}</strong> open/in-progress CQI action plan(s)
              {latestSsaLabel ? ` · ${latestSsaLabel}` : ""}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="meeting-prior-followup">
              Previous action plans &amp; SSA follow-up
            </Label>
            <Textarea
              id="meeting-prior-followup"
              rows={2}
              value={previousFollowUpNotes}
              onChange={(e) => setPreviousFollowUpNotes(e.target.value)}
              disabled={Boolean(existing)}
              placeholder="Progress on prior CQI plans/SSA, what is working well, barriers or resources needed..."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="meeting-successes">Successes &amp; safety tips</Label>
            <Textarea
              id="meeting-successes"
              rows={2}
              value={successesAndSafetyTips}
              onChange={(e) => setSuccessesAndSafetyTips(e.target.value)}
              disabled={Boolean(existing)}
              placeholder="Medication safety wins, positive team feedback, and safety tips..."
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Reviewed Events ({reviewedIncidentIds.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {incidents.length === 0 ? (
            <p className="text-sm text-muted-foreground">No recorded events available to link.</p>
          ) : (
            <div className="max-h-48 space-y-1.5 overflow-y-auto text-sm">
              {incidents.map((inc) => (
                <label key={inc.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={Boolean(existing)}
                    checked={reviewedIncidentIds.includes(inc.id)}
                    onChange={() =>
                      setReviewedIncidentIds((prev) =>
                        prev.includes(inc.id)
                          ? prev.filter((id) => id !== inc.id)
                          : [...prev, inc.id],
                      )
                    }
                  />
                  <span>
                    {inc.incidentDate} · {inc.eventKind === "incident" ? "Incident" : "Near Miss"} ·{" "}
                    {inc.medications.map((m) => m.drugName).join(", ")}
                  </span>
                </label>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Incident Analysis, Notes &amp; Action Items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="meeting-notes">Discussion &amp; trend analysis notes</Label>
            <p className="text-xs text-muted-foreground">
              Prompts: What happened? Why did it happen? Patterns or trends? Barriers or resources needed?
            </p>
            <Textarea
              id="meeting-notes"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={Boolean(existing)}
              placeholder="Trends observed, workflow bottlenecks, and team discussion..."
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>New action items</Label>
              {!existing ? (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() =>
                    setActionItems([...actionItems, { description: "", ownerName: "", dueDate: "" }])
                  }
                >
                  <Plus className="size-3.5" />
                  Add item
                </Button>
              ) : null}
            </div>

            {actionItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_160px_140px_auto]">
                <Input
                  placeholder="What needs to be done"
                  value={item.description}
                  disabled={Boolean(existing)}
                  onChange={(e) => {
                    const next = [...actionItems]
                    next[idx] = { ...next[idx], description: e.target.value }
                    setActionItems(next)
                  }}
                />
                <Input
                  placeholder="Responsible person"
                  value={item.ownerName ?? ""}
                  disabled={Boolean(existing)}
                  onChange={(e) => {
                    const next = [...actionItems]
                    next[idx] = { ...next[idx], ownerName: e.target.value }
                    setActionItems(next)
                  }}
                />
                <Input
                  type="date"
                  value={item.dueDate ?? ""}
                  disabled={Boolean(existing)}
                  onChange={(e) => {
                    const next = [...actionItems]
                    next[idx] = { ...next[idx], dueDate: e.target.value }
                    setActionItems(next)
                  }}
                />
                {!existing && actionItems.length > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setActionItems(actionItems.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                ) : null}
              </div>
            ))}
          </div>

          <label className="flex items-center gap-2 pt-2 text-sm">
            <input
              type="checkbox"
              disabled={Boolean(existing)}
              checked={sharedWithTeam}
              onChange={(e) => setSharedWithTeam(e.target.checked)}
            />
            Meeting minutes will be made accessible to the entire pharmacy team
          </label>
        </CardContent>
      </Card>

      {!existing ? (
        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Quarterly Meeting"}
          </Button>
        </div>
      ) : null}
    </form>
  )
}
