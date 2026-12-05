"use server"

import { createClient } from "@/lib/supabase/server"
import { sanitizeAuditMetadataForWrite } from "@/lib/audit-sanitize"
import type { AuditRow } from "@/lib/audit-view"

type EventType =
  | "auth.login"
  | "auth.logout"
  | "auth.login_failed"
  | "auth.signup"
  | "auth.password_change"
  | "auth.email_change"
  | "pharmacy.created"
  | "pharmacy.updated"
  | "pharmacy.switched"
  | "pharmacy.left"
  | "profile.updated"
  | "team.invite_created"
  | "team.invite_accepted"
  | "assessment.opened"
  | "pdf.generated"
  | "export.requested"
  | "consent.captured"
  | "signature.applied"
  | "vaccination.administered"
  | "adaptation.performed"
  | "medscheck.forms_generated"
  | "incident.created"
  | "incident.updated"
  | "cqi_plan.created"
  | "cqi_plan.updated"
  | "cqi_meeting.recorded"
  | "ssa.recorded"
  | "incident.export_requested"

export type AuditCategory = "all" | "auth" | "clinical" | "team" | "pharmacy"

export interface AuditLogQuery {
  limit?: number
  offset?: number
  eventType?: string
  category?: AuditCategory
  actorId?: string
  fromDate?: string
  toDate?: string
}

const CATEGORY_EVENTS: Record<Exclude<AuditCategory, "all">, readonly EventType[]> = {
  auth: [
    "auth.login",
    "auth.logout",
    "auth.login_failed",
    "auth.signup",
    "auth.password_change",
    "auth.email_change",
  ],
  clinical: [
    "assessment.opened",
    "consent.captured",
    "signature.applied",
    "vaccination.administered",
    "adaptation.performed",
    "medscheck.forms_generated",
    "pdf.generated",
    "export.requested",
    "incident.created",
    "incident.updated",
    "cqi_plan.created",
    "cqi_plan.updated",
    "cqi_meeting.recorded",
    "ssa.recorded",
    "incident.export_requested",
  ],
  team: ["team.invite_created", "team.invite_accepted", "profile.updated"],
  pharmacy: ["pharmacy.created", "pharmacy.updated", "pharmacy.switched", "pharmacy.left"],
}

function torontoDateBoundaryToIso(dateStr: string, endOfDay: boolean): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null
  const [y, m, d] = dateStr.split("-").map(Number)
  const hh = endOfDay ? 23 : 0
  const mm = endOfDay ? 59 : 0
  const ss = endOfDay ? 59 : 0
  const ms = endOfDay ? 999 : 0

  const utcGuess = Date.UTC(y, m - 1, d, hh, mm, ss, ms)
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(new Date(utcGuess))

  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  const torontoAsUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour") % 24,
    get("minute"),
    get("second"),
    ms,
  )
  const offsetMs = torontoAsUtc - utcGuess
  return new Date(utcGuess - offsetMs).toISOString()
}

export async function logAuditEvent(
  eventType: EventType,
  metadata: Record<string, unknown> = {},
  resourceType?: string,
  resourceId?: string,
) {
  try {
    const supabase = await createClient()
    const sanitizedMetadata = sanitizeAuditMetadataForWrite(eventType, metadata)
    await supabase.rpc("log_event", {
      p_event_type: eventType,
      p_resource_type: resourceType ?? null,
      p_resource_id: resourceId ?? null,
      p_metadata: sanitizedMetadata,
    })
  } catch {}
}

export async function getAuditLog(
  options: AuditLogQuery = {},
): Promise<{ rows: AuditRow[]; total: number }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { rows: [], total: 0 }

  const { data: profile } = await supabase
    .from("profiles")
    .select("pharmacy_id, is_platform_admin")
    .eq("id", user.id)
    .single()

  if (!profile) return { rows: [], total: 0 }
  if (!profile.is_platform_admin && !profile.pharmacy_id) return { rows: [], total: 0 }

  const limit = Math.max(1, Math.min(options.limit ?? 50, 2000))
  const offset = Math.max(0, options.offset ?? 0)

  let query = supabase
    .schema("audit")
    .from("log")
    .select("id, event_type, actor_id, pharmacy_id, resource_type, resource_id, metadata, created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1)

  if (!profile.is_platform_admin) {
    query = query.eq("pharmacy_id", profile.pharmacy_id)
  }

  if (options.eventType) {
    query = query.eq("event_type", options.eventType)
  } else if (options.category && options.category !== "all") {
    const events = CATEGORY_EVENTS[options.category]
    if (events) {
      query = query.in("event_type", events)
    }
  }

  if (options.actorId) {
    query = query.eq("actor_id", options.actorId)
  }

  if (options.fromDate) {
    const fromIso = torontoDateBoundaryToIso(options.fromDate, false)
    if (fromIso) query = query.gte("created_at", fromIso)
  }

  if (options.toDate) {
    const toIso = torontoDateBoundaryToIso(options.toDate, true)
    if (toIso) query = query.lte("created_at", toIso)
  }

  const { data, count } = await query
  return {
    rows: (data ?? []) as unknown as AuditRow[],
    total: count ?? 0,
  }
}
