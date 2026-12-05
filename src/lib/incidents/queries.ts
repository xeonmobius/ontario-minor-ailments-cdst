import { createClient } from "@/lib/supabase/server"
import { requireAuth } from "@/lib/auth-guards"
import type {
  AssociatedFactor,
  ContributingFactors,
  CqiActionPlan,
  CqiMeeting,
  CqiMeetingActionItem,
  CqiMeetingAttendee,
  CqiPlanStatus,
  DegreeOfHarm,
  DiscoveredByRole,
  IncidentEventKind,
  IncidentLocalDetailsInput,
  IncidentLocalStatus,
  IncidentMedication,
  IncidentRecord,
  IncidentRevision,
  IncidentType,
  MedicationStage,
  PatientAgeRange,
  PatientGender,
  PharmacyMemberOption,
  PrescriberRole,
  RouteOfAdministration,
  SafetySelfAssessment,
  SsaStatus,
  SsaTool,
} from "@/types/incidents"

function mapLocalDetails(row: Record<string, unknown> | null | undefined): IncidentLocalDetailsInput {
  return {
    status: ((row?.status as IncidentLocalStatus) ?? "open"),
    localReferenceCode: String(row?.local_reference_code ?? ""),
    internalNotes: String(row?.internal_notes ?? ""),
    staffDebriefNotes: String(row?.staff_debrief_notes ?? ""),
    isReliefEntry: Boolean(row?.is_relief_entry),
    reliefStaffName: String(row?.relief_staff_name ?? ""),
    reliefStaffRole: String(row?.relief_staff_role ?? ""),
    reliefStaffLicense: String(row?.relief_staff_license ?? ""),
  }
}

export function mapIncidentRow(
  row: Record<string, unknown>,
  localRow?: Record<string, unknown> | null,
): IncidentRecord {
  const embeddedLocal =
    localRow ??
    (Array.isArray(row.incident_local_details)
      ? (row.incident_local_details[0] as Record<string, unknown> | undefined)
      : (row.incident_local_details as Record<string, unknown> | null | undefined))

  return {
    id: String(row.id),
    anonymousExportId: String(row.anonymous_export_id),
    pharmacyId: String(row.pharmacy_id),
    eventKind: row.event_kind as IncidentEventKind,
    incidentDate: String(row.incident_date),
    incidentTime: String(row.incident_time).slice(0, 5),
    patientDob: row.patient_dob ? String(row.patient_dob) : null,
    patientAgeRange: (row.patient_age_range as PatientAgeRange | null) ?? null,
    patientGender: String(row.patient_gender) as PatientGender,
    incidentType: String(row.incident_type) as IncidentType,
    discoveredByRole: String(row.discovered_by_role) as DiscoveredByRole,
    prescriberRole: String(row.prescriber_role) as PrescriberRole,
    stagesInvolved: (row.stages_involved as MedicationStage[]) ?? [],
    medications: (row.medications as IncidentMedication[]) ?? [],
    routeOfAdministration: String(row.route_of_administration) as RouteOfAdministration,
    associatedFactors: (row.associated_factors as AssociatedFactor[]) ?? [],
    degreeOfHarm: (row.degree_of_harm as DegreeOfHarm | null) ?? null,
    description: String(row.description ?? ""),
    contributingFactors: (row.contributing_factors as ContributingFactors) ?? {
      categories: [],
      details: "",
    },
    actionsTaken: String(row.actions_taken ?? ""),
    schemaVersion: Number(row.schema_version ?? 1),
    createdBy: String(row.created_by),
    updatedBy: String(row.updated_by),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    local: mapLocalDetails(embeddedLocal),
  }
}

export async function listIncidents(): Promise<IncidentRecord[]> {
  const profile = await requireAuth()
  if (!profile.pharmacyId) return []

  const supabase = await createClient()
  const { data } = await supabase
    .from("incidents")
    .select("*, incident_local_details(*)")
    .eq("pharmacy_id", profile.pharmacyId)
    .order("incident_date", { ascending: false })
    .order("created_at", { ascending: false })

  return (data ?? []).map((row) => mapIncidentRow(row as Record<string, unknown>))
}

export async function getIncidentById(id: string): Promise<{
  incident: IncidentRecord
  revisions: IncidentRevision[]
  linkedPlans: CqiActionPlan[]
} | null> {
  const profile = await requireAuth()
  if (!profile.pharmacyId) return null

  const supabase = await createClient()
  const [{ data: incRow }, { data: revRows }, { data: planLinks }] = await Promise.all([
    supabase
      .from("incidents")
      .select("*, incident_local_details(*)")
      .eq("id", id)
      .eq("pharmacy_id", profile.pharmacyId)
      .single(),
    supabase
      .from("incident_revisions")
      .select("*")
      .eq("incident_id", id)
      .eq("pharmacy_id", profile.pharmacyId)
      .order("created_at", { ascending: false }),
    supabase
      .from("cqi_action_plan_incidents")
      .select("plan_id, cqi_action_plans(*)")
      .eq("incident_id", id),
  ])

  if (!incRow) return null

  const revisions: IncidentRevision[] = (revRows ?? []).map((r: Record<string, unknown>) => ({
    id: String(r.id),
    incidentId: String(r.incident_id),
    pharmacyId: String(r.pharmacy_id),
    actorId: String(r.actor_id),
    action: r.action as "created" | "updated",
    changedFields: (r.changed_fields as string[]) ?? [],
    createdAt: String(r.created_at),
  }))

  const linkedPlans: CqiActionPlan[] = (planLinks ?? [])
    .map((l: Record<string, unknown>) => l.cqi_action_plans as Record<string, unknown> | null)
    .filter((p): p is Record<string, unknown> => Boolean(p))
    .map((p) => mapCqiPlanRow(p, [id]))

  return {
    incident: mapIncidentRow(incRow as Record<string, unknown>),
    revisions,
    linkedPlans,
  }
}

export async function listPharmacyMembersForSelect(): Promise<PharmacyMemberOption[]> {
  const profile = await requireAuth()
  if (!profile.pharmacyId) return []

  const supabase = await createClient()
  const { data } = await supabase
    .from("pharmacy_members")
    .select("user_id, role, profiles(full_name)")
    .eq("pharmacy_id", profile.pharmacyId)
    .eq("is_active", true)

  return (data ?? []).map((row: Record<string, unknown>) => ({
    userId: String(row.user_id),
    fullName:
      (row.profiles as { full_name?: string } | null)?.full_name ?? "Team member",
    role: String(row.role),
  }))
}

export function mapCqiPlanRow(
  row: Record<string, unknown>,
  linkedIncidentIds: string[] = [],
): CqiActionPlan {
  return {
    id: String(row.id),
    pharmacyId: String(row.pharmacy_id),
    title: String(row.title),
    description: String(row.description ?? ""),
    rootCauseSummary: String(row.root_cause_summary ?? ""),
    assignedTo: row.assigned_to ? String(row.assigned_to) : null,
    dueDate: row.due_date ? String(row.due_date) : null,
    status: String(row.status) as CqiPlanStatus,
    verificationNotes: String(row.verification_notes ?? ""),
    linkedSsaId: row.linked_ssa_id ? String(row.linked_ssa_id) : null,
    linkedIncidentIds,
    createdBy: String(row.created_by),
    updatedBy: String(row.updated_by),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }
}

export async function listCqiPlans(): Promise<CqiActionPlan[]> {
  const profile = await requireAuth()
  if (!profile.pharmacyId) return []

  const supabase = await createClient()
  const { data } = await supabase
    .from("cqi_action_plans")
    .select("*, cqi_action_plan_incidents(incident_id)")
    .eq("pharmacy_id", profile.pharmacyId)
    .order("created_at", { ascending: false })

  return (data ?? []).map((row: Record<string, unknown>) => {
    const links = (row.cqi_action_plan_incidents as Array<{ incident_id: string }> | null) ?? []
    return mapCqiPlanRow(
      row,
      links.map((l) => l.incident_id),
    )
  })
}

export function mapCqiMeetingRow(row: Record<string, unknown>): CqiMeeting {
  const links = (row.cqi_meeting_incidents as Array<{ incident_id: string }> | null) ?? []
  const rawAgenda = (row.agenda_sections as Partial<CqiMeeting["agendaSections"]> | null) ?? {}
  return {
    id: String(row.id),
    pharmacyId: String(row.pharmacy_id),
    meetingDate: String(row.meeting_date),
    quarter: String(row.quarter),
    attendees: (row.attendees as CqiMeetingAttendee[]) ?? [],
    notes: String(row.notes ?? ""),
    actionItems: (row.action_items as CqiMeetingActionItem[]) ?? [],
    agendaSections: {
      noteTaker: String(rawAgenda.noteTaker ?? ""),
      previousFollowUpNotes: String(rawAgenda.previousFollowUpNotes ?? ""),
      successesAndSafetyTips: String(rawAgenda.successesAndSafetyTips ?? ""),
      sharedWithTeam: Boolean(rawAgenda.sharedWithTeam),
    },
    reviewedIncidentIds: links.map((l) => l.incident_id),
    createdBy: String(row.created_by),
    updatedBy: String(row.updated_by),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }
}

export async function listCqiMeetings(): Promise<CqiMeeting[]> {
  const profile = await requireAuth()
  if (!profile.pharmacyId) return []

  const supabase = await createClient()
  const { data } = await supabase
    .from("cqi_meetings")
    .select("*, cqi_meeting_incidents(incident_id)")
    .eq("pharmacy_id", profile.pharmacyId)
    .order("meeting_date", { ascending: false })

  return (data ?? []).map((row) => mapCqiMeetingRow(row as Record<string, unknown>))
}

export async function getCqiMeetingById(id: string): Promise<CqiMeeting | null> {
  const profile = await requireAuth()
  if (!profile.pharmacyId) return null

  const supabase = await createClient()
  const { data } = await supabase
    .from("cqi_meetings")
    .select("*, cqi_meeting_incidents(incident_id)")
    .eq("id", id)
    .eq("pharmacy_id", profile.pharmacyId)
    .single()

  if (!data) return null
  return mapCqiMeetingRow(data as Record<string, unknown>)
}

export async function listSafetySelfAssessments(): Promise<SafetySelfAssessment[]> {
  const profile = await requireAuth()
  if (!profile.pharmacyId) return []

  const supabase = await createClient()
  const { data } = await supabase
    .from("safety_self_assessments")
    .select("*")
    .eq("pharmacy_id", profile.pharmacyId)
    .order("completed_date", { ascending: false })
    .order("created_at", { ascending: false })

  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: String(row.id),
    pharmacyId: String(row.pharmacy_id),
    tool: String(row.tool) as SsaTool,
    status: String(row.status) as SsaStatus,
    completedDate: row.completed_date ? String(row.completed_date) : null,
    nextDueDate: row.next_due_date ? String(row.next_due_date) : null,
    externalReference: String(row.external_reference ?? ""),
    findingsSummary: String(row.findings_summary ?? ""),
    createdBy: String(row.created_by),
    updatedBy: String(row.updated_by),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }))
}
