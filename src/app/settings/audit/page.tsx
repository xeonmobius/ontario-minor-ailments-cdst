import { ScrollText } from "lucide-react"
import { requireRole } from "@/lib/auth-guards"
import { createClient } from "@/lib/supabase/server"
import { getAuditLog } from "@/lib/audit-actions"
import { describeAuditEvent, formatWhen, type AuditRow } from "@/lib/audit-view"
import { PageShell } from "@/components/page-shell"

export const metadata = { title: "Audit Log — CDST" }

const EVENT_LIMIT = 200

/**
 * The pharmacy's audit log, in plain words. It shows what was recorded, by
 * whom and when. The log holds no patient information by design, so nothing
 * here is identifying beyond the team members' own names.
 */
export default async function AuditPage() {
  await requireRole("owner")
  const rows = (await getAuditLog(EVENT_LIMIT, 0)) as unknown as AuditRow[]

  // Names for the team members who did each action; anything that cannot be
  // looked up is shown as "Team member" rather than failing the page.
  const actorIds = [...new Set(rows.map((row) => row.actor_id).filter(Boolean))]
  let names = new Map<string, string | null>()
  if (actorIds.length > 0) {
    const supabase = await createClient()
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", actorIds)
    names = new Map(((data ?? []) as { id: string; full_name: string | null }[]).map((p) => [p.id, p.full_name]))
  }

  const events = rows.map((row) => describeAuditEvent(row, names.get(row.actor_id) ?? null))

  return (
    <PageShell title="Audit Log" mainClassName="space-y-6">
      <p className="text-sm text-muted-foreground">
        What was done in this pharmacy&apos;s account, by whom and when. Each entry is chained to the one before it, so a
        changed or deleted entry breaks the chain. The log holds no patient information.
      </p>

      {events.length === 0 ? (
        <div role="status" className="rounded-lg border bg-card p-4 text-sm">
          <p className="font-medium">No audit events recorded yet.</p>
          <p className="mt-1 text-muted-foreground">
            If you expected entries here, the audit log may not be set up in the database. MedsCheck signings are only
            recorded after you run the database script that adds their event type.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">When</th>
                <th scope="col" className="px-3 py-2 font-medium">Who</th>
                <th scope="col" className="px-3 py-2 font-medium">Event</th>
                <th scope="col" className="px-3 py-2 font-medium">Details</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id} className="border-t align-top">
                  <td className="whitespace-nowrap px-3 py-2">{formatWhen(rows.find((row) => row.id === event.id)!.created_at)}</td>
                  <td className="px-3 py-2">{event.who}</td>
                  <td className="px-3 py-2 font-medium">{event.title}</td>
                  <td className="px-3 py-2">
                    {event.details.length === 0 && !event.fingerprint ? (
                      <span className="text-muted-foreground">—</span>
                    ) : null}
                    {event.details.length > 0 ? (
                      <ul className="list-disc pl-4">
                        {event.details.map((detail) => (
                          <li key={detail}>{detail}</li>
                        ))}
                      </ul>
                    ) : null}
                    {event.fingerprint ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Acknowledgement fingerprint
                        <code className="mt-0.5 block break-all font-mono text-[11px] text-foreground">{event.fingerprint}</code>
                      </p>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <ScrollText className="size-3.5" aria-hidden="true" />
        Showing the most recent {events.length} of up to {EVENT_LIMIT} entries.
      </p>
    </PageShell>
  )
}
