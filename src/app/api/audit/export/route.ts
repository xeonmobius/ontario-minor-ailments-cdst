import { requireRole } from "@/lib/auth-guards"
import { getAuditLog, logAuditEvent, type AuditCategory } from "@/lib/audit-actions"
import { describeAuditEvent, formatWhen } from "@/lib/audit-view"
import { createClient } from "@/lib/supabase/server"

const VALID_CATEGORIES = new Set<AuditCategory>(["auth", "clinical", "team", "pharmacy"])
const DATE_PARAM_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/
const EXPORT_LIMIT = 2000

function csvCell(value: string): string {
  const neutralized = FORMULA_PREFIX_PATTERN.test(value) ? `'${value}` : value
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`
  }
  return neutralized
}

function todayInToronto(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}

export async function GET(request: Request): Promise<Response> {
  await requireRole("owner")

  const { searchParams } = new URL(request.url)
  const rawCategory = searchParams.get("category") ?? undefined
  const category =
    rawCategory && VALID_CATEGORIES.has(rawCategory as AuditCategory)
      ? (rawCategory as AuditCategory)
      : undefined
  const rawActor = searchParams.get("actor")?.trim()
  const actorId = rawActor ? rawActor : undefined
  const rawFrom = searchParams.get("from")?.trim()
  const fromDate = rawFrom && DATE_PARAM_PATTERN.test(rawFrom) ? rawFrom : undefined
  const rawTo = searchParams.get("to")?.trim()
  const toDate = rawTo && DATE_PARAM_PATTERN.test(rawTo) ? rawTo : undefined

  const { rows } = await getAuditLog({
    category,
    actorId,
    fromDate,
    toDate,
    limit: EXPORT_LIMIT,
    offset: 0,
  })

  const actorIds = [...new Set(rows.map((row) => row.actor_id).filter(Boolean))]
  let names = new Map<string, string | null>()
  if (actorIds.length > 0) {
    const supabase = await createClient()
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", actorIds)
    names = new Map(
      ((data ?? []) as { id: string; full_name: string | null }[]).map((p) => [p.id, p.full_name]),
    )
  }

  await logAuditEvent("export.requested", { format: "csv" })

  const header = ["When", "Who", "Event", "Event Type", "Details", "Fingerprint"]
  const lines = [header.map(csvCell).join(",")]

  for (const row of rows) {
    const described = describeAuditEvent(row, names.get(row.actor_id) ?? null)
    const cells = [
      formatWhen(row.created_at),
      described.who,
      described.title,
      row.event_type,
      described.details.join("; "),
      described.fingerprint ?? "",
    ]
    lines.push(cells.map(csvCell).join(","))
  }

  const csv = lines.join("\r\n")
  const filename = `audit-log-${todayInToronto()}.csv`

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  })
}
