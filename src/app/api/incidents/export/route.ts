import { requireRole } from "@/lib/auth-guards"
import { logAuditEvent } from "@/lib/audit-actions"
import {
  serializeOffboardingCsv,
  serializeOffboardingJson,
} from "@/lib/incidents/export"
import {
  listCqiMeetings,
  listCqiPlans,
  listIncidents,
  listSafetySelfAssessments,
} from "@/lib/incidents/queries"
import { todayIsoToronto } from "@/lib/incidents/validate"

export async function GET(request: Request): Promise<Response> {
  const profile = await requireRole("owner")
  if (!profile.pharmacyId) {
    return new Response("No active pharmacy.", { status: 400 })
  }

  const { searchParams } = new URL(request.url)
  const format = searchParams.get("format") === "csv" ? "csv" : "json"

  const [incidents, cqiActionPlans, cqiMeetings, safetySelfAssessments] =
    await Promise.all([
      listIncidents(),
      listCqiPlans(),
      listCqiMeetings(),
      listSafetySelfAssessments(),
    ])

  const bundle = {
    exportedAt: new Date().toISOString(),
    pharmacyId: profile.pharmacyId,
    incidents,
    cqiActionPlans,
    cqiMeetings,
    safetySelfAssessments,
  }

  await logAuditEvent("incident.export_requested", { format })

  const dateStamp = todayIsoToronto()
  if (format === "csv") {
    return new Response(serializeOffboardingCsv(bundle), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="aims-records-${dateStamp}.csv"`,
        "Cache-Control": "no-store",
      },
    })
  }

  return new Response(serializeOffboardingJson(bundle), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="aims-records-${dateStamp}.json"`,
      "Cache-Control": "no-store",
    },
  })
}
