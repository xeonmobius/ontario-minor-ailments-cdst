import Link from "next/link"
import { ScrollText } from "lucide-react"
import { requireRole } from "@/lib/auth-guards"
import { createClient } from "@/lib/supabase/server"
import { getAuditLog, type AuditCategory } from "@/lib/audit-actions"
import { describeAuditEvent, formatWhen } from "@/lib/audit-view"
import { PageShell } from "@/components/page-shell"
import { AuditFilters, type AuditActorOption } from "@/components/audit/audit-filters"
import { buttonVariants } from "@/components/ui/button"

export const metadata = { title: "Audit Log — CDST" }

const PAGE_SIZE = 50
const VALID_CATEGORIES = new Set<AuditCategory>(["all", "auth", "clinical", "team", "pharmacy"])
const DATE_PARAM_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

function buildQueryString(params: {
  category?: AuditCategory
  actor?: string
  from?: string
  to?: string
  page?: number
}): string {
  const qs = new URLSearchParams()
  if (params.category && params.category !== "all") qs.set("category", params.category)
  if (params.actor) qs.set("actor", params.actor)
  if (params.from) qs.set("from", params.from)
  if (params.to) qs.set("to", params.to)
  if (params.page && params.page > 1) qs.set("page", String(params.page))
  return qs.toString()
}

type MemberRow = {
  user_id?: string | null
  profiles?:
    | { id?: string | null; full_name?: string | null }
    | { id?: string | null; full_name?: string | null }[]
    | null
}

/**
 * The pharmacy's audit log, in plain words. It shows what was recorded, by
 * whom and when. The log holds no patient information by design, and all
 * metadata is sanitized on write, display, and export.
 */
export default async function AuditPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}) {
  const profile = await requireRole("owner")
  const resolved = (await searchParams) ?? {}

  const rawCategory = firstParam(resolved.category)
  const category: AuditCategory =
    rawCategory && VALID_CATEGORIES.has(rawCategory as AuditCategory)
      ? (rawCategory as AuditCategory)
      : "all"
  const actor = firstParam(resolved.actor)?.trim() || undefined
  const rawFrom = firstParam(resolved.from)?.trim()
  const fromDate = rawFrom && DATE_PARAM_PATTERN.test(rawFrom) ? rawFrom : undefined
  const rawTo = firstParam(resolved.to)?.trim()
  const toDate = rawTo && DATE_PARAM_PATTERN.test(rawTo) ? rawTo : undefined
  const parsedPage = Number.parseInt(firstParam(resolved.page) ?? "1", 10)
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1
  const offset = (page - 1) * PAGE_SIZE

  const hasActiveFilters =
    category !== "all" || Boolean(actor) || Boolean(fromDate) || Boolean(toDate)

  const { rows, total } = await getAuditLog({
    category: category === "all" ? undefined : category,
    actorId: actor,
    fromDate,
    toDate,
    limit: PAGE_SIZE,
    offset,
  })

  const supabase = await createClient()
  const names = new Map<string, string | null>()
  const actorMap = new Map<string, string>()

  if (profile.pharmacyId) {
    const { data: members } = await supabase
      .from("pharmacy_members")
      .select("user_id, profiles(id, full_name)")
      .eq("pharmacy_id", profile.pharmacyId)
      .eq("is_active", true)

    for (const member of (members ?? []) as MemberRow[]) {
      const joined = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles
      const id = joined?.id ?? member.user_id
      const fullName = joined?.full_name ?? null
      if (id) {
        names.set(id, fullName)
        actorMap.set(id, fullName ?? "Team member")
      }
    }
  }

  // Fallback profile lookup for actors not in active pharmacy_members (e.g., former members or platform admins).
  const missingActorIds = [...new Set(rows.map((row) => row.actor_id).filter((id) => id && !names.has(id)))]
  if (missingActorIds.length > 0) {
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", missingActorIds)
    for (const p of (data ?? []) as { id: string; full_name: string | null }[]) {
      names.set(p.id, p.full_name)
    }
  }

  const actors: AuditActorOption[] = [...actorMap.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name))

  const events = rows.map((row) => describeAuditEvent(row, names.get(row.actor_id) ?? null))

  const filterQs = buildQueryString({ category, actor, from: fromDate, to: toDate })
  const exportHref = filterQs ? `/api/audit/export?${filterQs}` : "/api/audit/export"

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const hasPrevious = page > 1
  const hasNext = page < totalPages
  const startEntry = total === 0 ? 0 : offset + 1
  const endEntry = offset + rows.length

  const pageHref = (targetPage: number) => {
    const qs = buildQueryString({ category, actor, from: fromDate, to: toDate, page: targetPage })
    return qs ? `/settings/audit?${qs}` : "/settings/audit"
  }

  return (
    <PageShell title="Audit Log" mainClassName="space-y-6">
      <p className="text-sm text-muted-foreground">
        What was done in this pharmacy&apos;s account, by whom and when. Each entry is chained to the one before it, so a
        changed or deleted entry breaks the chain. The log holds no patient information.
      </p>

      <AuditFilters
        actors={actors}
        initialCategory={category}
        initialActor={actor}
        initialFrom={fromDate}
        initialTo={toDate}
        exportHref={exportHref}
      />

      {events.length === 0 ? (
        hasActiveFilters ? (
          <div role="status" className="rounded-lg border bg-card p-4 text-sm">
            <p className="font-medium">No audit events match your filters.</p>
            <p className="mt-1 text-muted-foreground">
              Try widening your date range or{" "}
              <Link href="/settings/audit" className="underline underline-offset-4 hover:text-foreground">
                clear filters
              </Link>{" "}
              to view all recorded events.
            </p>
          </div>
        ) : (
          <div role="status" className="rounded-lg border bg-card p-4 text-sm">
            <p className="font-medium">No audit events recorded yet.</p>
            <p className="mt-1 text-muted-foreground">
              If you expected entries here, the audit log may not be set up in the database. MedsCheck signings and
              Adaptation/Renewal events are recorded after you run the database scripts that add their event types.
            </p>
          </div>
        )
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
              {events.map((event) => {
                const row = rows.find((r) => r.id === event.id)!
                return (
                  <tr key={event.id} className="border-t align-top">
                    <td className="whitespace-nowrap px-3 py-2">{formatWhen(row.created_at)}</td>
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
                          {event.fingerprintLabel ?? "Acknowledgement fingerprint"}
                          <code className="mt-0.5 block break-all font-mono text-[11px] text-foreground">
                            {event.fingerprint}
                          </code>
                        </p>
                      ) : null}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ScrollText className="size-3.5" aria-hidden="true" />
          {total > 0
            ? `Showing ${startEntry}–${endEntry} of ${total} entries`
            : "Showing 0 entries"}
        </p>

        {total > PAGE_SIZE ? (
          <nav aria-label="Audit log pagination" className="flex items-center gap-2">
            {hasPrevious ? (
              <Link
                href={pageHref(page - 1)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Previous
              </Link>
            ) : null}
            {hasNext ? (
              <Link
                href={pageHref(page + 1)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Next
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </PageShell>
  )
}
