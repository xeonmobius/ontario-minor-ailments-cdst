import Link from "next/link"
import { notFound } from "next/navigation"
import { PageShell } from "@/components/page-shell"
import { IncidentForm } from "@/components/incidents/incident-form"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getIncidentById } from "@/lib/incidents/queries"

export default async function IncidentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const detail = await getIncidentById(id)

  if (!detail) {
    notFound()
  }

  return (
    <PageShell title="Event Record" mainClassName="space-y-8">
      <IncidentForm existing={detail.incident} />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Linked CQI Action Plans</CardTitle>
          <Link href="/incidents/cqi" className="text-sm font-medium text-primary hover:underline">
            Manage CQI Plans →
          </Link>
        </CardHeader>
        <CardContent>
          {detail.linkedPlans.length === 0 ? (
            <p className="text-sm text-muted-foreground">No CQI action plans linked yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {detail.linkedPlans.map((plan) => (
                <li key={plan.id} className="flex items-center justify-between rounded-md border p-2.5">
                  <span className="font-medium">{plan.title}</span>
                  <Badge variant="outline">{plan.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Revision History</CardTitle>
        </CardHeader>
        <CardContent>
          {detail.revisions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No revisions recorded.</p>
          ) : (
            <ul className="space-y-2 text-xs text-muted-foreground">
              {detail.revisions.map((rev) => (
                <li key={rev.id} className="flex items-center justify-between border-b pb-1.5 last:border-b-0">
                  <span>
                    <strong className="text-foreground capitalize">{rev.action}</strong> by{" "}
                    {rev.actorId}
                  </span>
                  <span>{new Date(rev.createdAt).toLocaleString("en-CA")}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </PageShell>
  )
}
