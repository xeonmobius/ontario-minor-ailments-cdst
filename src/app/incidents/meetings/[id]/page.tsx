import { notFound } from "next/navigation"
import { PageShell } from "@/components/page-shell"
import { CqiMeetingForm } from "@/components/incidents/meeting-form"
import {
  getCqiMeetingById,
  listIncidents,
  listPharmacyMembersForSelect,
} from "@/lib/incidents/queries"
import { loadPharmacyContext } from "@/lib/pharmacy-context"

export default async function CqiMeetingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [{ pharmacyName }, meeting, members, incidents] = await Promise.all([
    loadPharmacyContext(),
    getCqiMeetingById(id),
    listPharmacyMembersForSelect(),
    listIncidents(),
  ])

  if (!meeting) {
    notFound()
  }

  return (
    <PageShell title={`CQI Meeting — ${meeting.quarter}`}>
      <CqiMeetingForm
        existing={meeting}
        pharmacyName={pharmacyName ?? "Ontario Pharmacy"}
        members={members}
        incidents={incidents}
      />
    </PageShell>
  )
}
