"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { requireAuth } from "@/lib/auth-guards"
import { logAuditEvent } from "@/lib/audit-actions"
import { computeNextSsaDueDate } from "@/lib/incidents/ssa-helpers"
import type { SsaStatus, SsaTool } from "@/types/incidents"

export interface RecordSsaInput {
  tool: SsaTool
  status: SsaStatus
  completedDate: string | null
  nextDueDate: string | null
  externalReference: string
  findingsSummary: string
}

export async function recordSsaAction(
  input: RecordSsaInput,
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const profile = await requireAuth()
  if (!profile.pharmacyId || !profile.activeRole) {
    return { ok: false, error: "An active pharmacy membership is required." }
  }

  if (input.status === "completed" && !input.completedDate) {
    return { ok: false, error: "Completion date is required for completed assessments." }
  }

  const nextDue =
    input.nextDueDate ||
    (input.completedDate ? computeNextSsaDueDate(input.completedDate) : null)

  const supabase = await createClient()
  const { data: inserted, error } = await supabase
    .from("safety_self_assessments")
    .insert({
      pharmacy_id: profile.pharmacyId,
      tool: input.tool,
      status: input.status,
      completed_date: input.completedDate || null,
      next_due_date: nextDue,
      external_reference: input.externalReference.trim(),
      findings_summary: input.findingsSummary.trim(),
      created_by: profile.id,
      updated_by: profile.id,
    })
    .select("id")
    .single()

  if (error || !inserted) {
    return { ok: false, error: error?.message ?? "Failed to record Safety Self-Assessment." }
  }

  const ssaId = String(inserted.id)
  await logAuditEvent(
    "ssa.recorded",
    { tool: input.tool, status: input.status },
    "ssa",
    ssaId,
  )

  revalidatePath("/incidents/ssa")
  return { ok: true, id: ssaId }
}
