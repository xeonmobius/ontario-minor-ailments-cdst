import Link from "next/link"
import { CalendarDays, Plus } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { IncidentNav } from "@/components/incidents/incident-nav"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { listCqiMeetings } from "@/lib/incidents/queries"
import { loadPharmacyContext } from "@/lib/pharmacy-context"

export default async function CqiMeetingsPage() {
  const [{ profile, pharmacyName, memberships }, meetings] = await Promise.all([
    loadPharmacyContext(),
    listCqiMeetings(),
  ])

  return (
    <AppShell
      title="Incident Reporting"
      subtitle="Quarterly CQI meetings & inspection minutes"
      footer="Incident Reporting — For pharmacist & pharmacy technician use only"
      profile={profile}
      pharmacyName={pharmacyName}
      memberships={memberships}
    >
      <IncidentNav />

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight">Quarterly CQI Meetings</h2>
        <Link href="/incidents/meetings/new" className={buttonVariants({ size: "sm" })}>
          <Plus className="size-4" />
          Record Meeting
        </Link>
      </div>

      {meetings.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CalendarDays className="size-5" />
            </div>
            <div>
              <p className="font-medium">No quarterly CQI meetings recorded</p>
              <p className="mt-1 text-sm text-muted-foreground">
                OCP AIMS requires quarterly CQI meetings reviewing incidents, near misses, and action items.
              </p>
            </div>
            <Link href="/incidents/meetings/new" className={buttonVariants({ size: "sm" })}>
              Record first meeting
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {meetings.map((mt) => (
            <Link key={mt.id} href={`/incidents/meetings/${mt.id}`} className="block">
              <Card className="transition-colors hover:border-primary/40">
                <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{mt.quarter}</span>
                      <Badge variant="outline">{mt.meetingDate}</Badge>
                      <Badge variant="secondary">{mt.reviewedIncidentIds.length} reviewed</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {mt.attendees.length} attendee(s) · {mt.actionItems.length} action item(s)
                    </p>
                  </div>
                  <span className="text-xs font-medium text-primary">View / PDF →</span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  )
}
