"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { requireAuth } from "@/lib/auth-guards"
import { logAuditEvent } from "@/lib/audit-actions"
import type { CqiPlanStatus } from "@/types/incidents"

export interface CqiPlanInput {
  title: string
  description: string
  rootCauseSummary: string
  assignedTo: string | null
  dueDate: string | null
  status: CqiPlanStatus
  verificationNotes: string
  linkedSsaId: string | null
  linkedIncidentIds: string[]
}

export async function createCqiPlanAction(
  input: CqiPlanInput,
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const profile = await requireAuth()
  if (!profile.pharmacyId || !profile.activeRole) {
    return { ok: false, error: "An active pharmacy membership is required." }
  }

  if (!input.title.trim()) {
    return { ok: false, error: "Action plan title is required." }
  }

  const supabase = await createClient()
  const { data: inserted, error } = await supabase
    .from("cqi_action_plans")
    .insert({
      pharmacy_id: profile.pharmacyId,
      title: input.title.trim(),
      description: input.description.trim(),
      root_cause_summary: input.rootCauseSummary.trim(),
      assigned_to: input.assignedTo || null,
      due_date: input.dueDate || null,
      status: input.status || "open",
      verification_notes: input.verificationNotes.trim(),
      linked_ssa_id: input.linkedSsaId || null,
      created_by: profile.id,
      updated_by: profile.id,
    })
    .select("id")
    .single()

  if (error || !inserted) {
    return { ok: false, error: error?.message ?? "Failed to create CQI action plan." }
  }

  const planId = String(inserted.id)

  if (input.linkedIncidentIds.length > 0) {
    await supabase.from("cqi_action_plan_incidents").insert(
      input.linkedIncidentIds.map((incidentId) => ({
        plan_id: planId,
        incident_id: incidentId,
      })),
    )
  }

  await logAuditEvent("cqi_plan.created", { status: input.status || "open" }, "cqi_plan", planId)
  revalidatePath("/incidents/cqi")
  return { ok: true, id: planId }
}

export async function updateCqiPlanStatusAction(
  id: string,
  status: CqiPlanStatus,
  verificationNotes?: string,
): Promise<{ ok: boolean; error?: string }> {
  const profile = await requireAuth()
  if (!profile.pharmacyId || !profile.activeRole) {
    return { ok: false, error: "An active pharmacy membership is required." }
  }

  const supabase = await createClient()
  const payload: Record<string, unknown> = {
    status,
    updated_by: profile.id,
    updated_at: new Date().toISOString(),
  }
  if (verificationNotes !== undefined) {
    payload.verification_notes = verificationNotes.trim()
  }

  const { error } = await supabase
    .from("cqi_action_plans")
    .update(payload)
    .eq("id", id)
    .eq("pharmacy_id", profile.pharmacyId)

  if (error) {
    return { ok: false, error: error.message }
  }

  await logAuditEvent("cqi_plan.updated", { status }, "cqi_plan", id)
  revalidatePath("/incidents/cqi")
  return { ok: true }
}
