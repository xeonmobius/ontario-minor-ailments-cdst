"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { requireAuth } from "@/lib/auth-guards"
import { logAuditEvent } from "@/lib/audit-actions"
import type {
  CqiMeetingActionItem,
  CqiMeetingAgendaSections,
  CqiMeetingAttendee,
} from "@/types/incidents"

export interface CqiMeetingInput {
  meetingDate: string
  quarter: string
  attendees: CqiMeetingAttendee[]
  notes: string
  actionItems: CqiMeetingActionItem[]
  agendaSections?: CqiMeetingAgendaSections
  reviewedIncidentIds: string[]
}

export async function createCqiMeetingAction(
  input: CqiMeetingInput,
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const profile = await requireAuth()
  if (!profile.pharmacyId || !profile.activeRole) {
    return { ok: false, error: "An active pharmacy membership is required." }
  }

  if (!input.meetingDate || !input.quarter.trim()) {
    return { ok: false, error: "Meeting date and quarter are required." }
  }
  if (input.attendees.length === 0) {
    return { ok: false, error: "Record at least one attendee." }
  }

  const supabase = await createClient()
  const { data: inserted, error } = await supabase
    .from("cqi_meetings")
    .insert({
      pharmacy_id: profile.pharmacyId,
      meeting_date: input.meetingDate,
      quarter: input.quarter.trim(),
      attendees: input.attendees,
      notes: input.notes.trim(),
      action_items: input.actionItems,
      agenda_sections: {
        noteTaker: input.agendaSections?.noteTaker.trim() ?? "",
        previousFollowUpNotes: input.agendaSections?.previousFollowUpNotes.trim() ?? "",
        successesAndSafetyTips: input.agendaSections?.successesAndSafetyTips.trim() ?? "",
        sharedWithTeam: Boolean(input.agendaSections?.sharedWithTeam),
      },
      created_by: profile.id,
      updated_by: profile.id,
    })
    .select("id")
    .single()

  if (error || !inserted) {
    return { ok: false, error: error?.message ?? "Failed to save CQI meeting." }
  }

  const meetingId = String(inserted.id)

  if (input.reviewedIncidentIds.length > 0) {
    await supabase.from("cqi_meeting_incidents").insert(
      input.reviewedIncidentIds.map((incidentId) => ({
        meeting_id: meetingId,
        incident_id: incidentId,
      })),
    )
  }

  await logAuditEvent(
    "cqi_meeting.recorded",
    { quarter: input.quarter.trim() },
    "cqi_meeting",
    meetingId,
  )

  revalidatePath("/incidents/meetings")
  return { ok: true, id: meetingId }
}
