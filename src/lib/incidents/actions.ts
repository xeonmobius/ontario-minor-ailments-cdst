"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { requireAuth } from "@/lib/auth-guards"
import { logAuditEvent } from "@/lib/audit-actions"
import { validateIncident } from "@/lib/incidents/validate"
import type { IncidentCoreInput, IncidentLocalDetailsInput } from "@/types/incidents"

export interface IncidentActionResult {
  ok: boolean
  id?: string
  error?: string
  issues?: Array<{ field: string; message: string }>
}

function normalizeCorePayload(core: IncidentCoreInput) {
  return {
    event_kind: core.eventKind,
    incident_date: core.incidentDate,
    incident_time: core.incidentTime,
    patient_dob: core.patientDob || null,
    patient_age_range: core.patientAgeRange || null,
    patient_gender: core.patientGender,
    incident_type: core.incidentType,
    discovered_by_role: core.discoveredByRole,
    prescriber_role: core.prescriberRole,
    stages_involved: core.stagesInvolved,
    medications: core.medications,
    route_of_administration: core.routeOfAdministration,
    associated_factors: core.associatedFactors,
    degree_of_harm: core.eventKind === "near_miss" ? null : core.degreeOfHarm,
    description: core.description.trim(),
    contributing_factors: core.contributingFactors,
    actions_taken: core.actionsTaken.trim(),
  }
}

function normalizeLocalPayload(local: IncidentLocalDetailsInput) {
  return {
    status: local.status || "open",
    local_reference_code: local.localReferenceCode.trim(),
    internal_notes: local.internalNotes.trim(),
    staff_debrief_notes: local.staffDebriefNotes.trim(),
    is_relief_entry: Boolean(local.isReliefEntry),
    relief_staff_name: local.isReliefEntry ? local.reliefStaffName.trim() : "",
    relief_staff_role: local.isReliefEntry ? local.reliefStaffRole.trim() : "",
    relief_staff_license: local.isReliefEntry ? local.reliefStaffLicense.trim() : "",
  }
}

export async function createIncidentAction(
  core: IncidentCoreInput,
  local: IncidentLocalDetailsInput,
): Promise<IncidentActionResult> {
  const profile = await requireAuth()
  if (!profile.pharmacyId || !profile.activeRole) {
    return { ok: false, error: "An active pharmacy membership is required." }
  }

  const normalizedCore: IncidentCoreInput = {
    ...core,
    degreeOfHarm: core.eventKind === "near_miss" ? null : core.degreeOfHarm,
  }

  const issues = validateIncident(normalizedCore)
  if (issues.length > 0) {
    return {
      ok: false,
      error: "Please complete all required AIMS fields before saving.",
      issues,
    }
  }

  const supabase = await createClient()
  const { data: inserted, error: insertError } = await supabase
    .from("incidents")
    .insert({
      pharmacy_id: profile.pharmacyId,
      ...normalizeCorePayload(normalizedCore),
      created_by: profile.id,
      updated_by: profile.id,
    })
    .select("id")
    .single()

  if (insertError || !inserted) {
    return { ok: false, error: insertError?.message ?? "Failed to record event." }
  }

  const incidentId = String(inserted.id)
  const localPayload = normalizeLocalPayload(local)

  const { error: localError } = await supabase.from("incident_local_details").insert({
    incident_id: incidentId,
    pharmacy_id: profile.pharmacyId,
    ...localPayload,
    updated_by: profile.id,
  })

  if (localError) {
    return { ok: false, error: localError.message }
  }

  await supabase.from("incident_revisions").insert({
    incident_id: incidentId,
    pharmacy_id: profile.pharmacyId,
    actor_id: profile.id,
    action: "created",
    changed_fields: ["initial_record"],
  })

  await logAuditEvent(
    "incident.created",
    {
      event_kind: normalizedCore.eventKind,
      incident_type: normalizedCore.incidentType,
      is_relief_entry: String(localPayload.is_relief_entry),
    },
    "incident",
    incidentId,
  )

  revalidatePath("/incidents")
  return { ok: true, id: incidentId }
}

export async function updateIncidentAction(
  id: string,
  core: IncidentCoreInput,
  local: IncidentLocalDetailsInput,
): Promise<IncidentActionResult> {
  const profile = await requireAuth()
  if (!profile.pharmacyId || !profile.activeRole) {
    return { ok: false, error: "An active pharmacy membership is required." }
  }

  const normalizedCore: IncidentCoreInput = {
    ...core,
    degreeOfHarm: core.eventKind === "near_miss" ? null : core.degreeOfHarm,
  }

  const issues = validateIncident(normalizedCore)
  if (issues.length > 0) {
    return {
      ok: false,
      error: "Please complete all required AIMS fields before saving.",
      issues,
    }
  }

  const supabase = await createClient()
  const now = new Date().toISOString()

  const { error: updateError } = await supabase
    .from("incidents")
    .update({
      ...normalizeCorePayload(normalizedCore),
      updated_by: profile.id,
      updated_at: now,
    })
    .eq("id", id)
    .eq("pharmacy_id", profile.pharmacyId)

  if (updateError) {
    return { ok: false, error: updateError.message }
  }

  const localPayload = normalizeLocalPayload(local)
  const { error: localError } = await supabase
    .from("incident_local_details")
    .upsert({
      incident_id: id,
      pharmacy_id: profile.pharmacyId,
      ...localPayload,
      updated_by: profile.id,
      updated_at: now,
    })

  if (localError) {
    return { ok: false, error: localError.message }
  }

  await supabase.from("incident_revisions").insert({
    incident_id: id,
    pharmacy_id: profile.pharmacyId,
    actor_id: profile.id,
    action: "updated",
    changed_fields: Object.keys(normalizeCorePayload(normalizedCore)),
  })

  await logAuditEvent(
    "incident.updated",
    {
      event_kind: normalizedCore.eventKind,
      status: localPayload.status,
      is_relief_entry: String(localPayload.is_relief_entry),
    },
    "incident",
    id,
  )

  revalidatePath("/incidents")
  revalidatePath(`/incidents/${id}`)
  return { ok: true, id }
}
