import { PageShell } from "@/components/page-shell"
import { CqiMeetingForm } from "@/components/incidents/meeting-form"
import {
  listCqiPlans,
  listIncidents,
  listPharmacyMembersForSelect,
  listSafetySelfAssessments,
} from "@/lib/incidents/queries"
import { loadPharmacyContext } from "@/lib/pharmacy-context"

export default async function NewCqiMeetingPage() {
  const [{ pharmacyName }, members, incidents, plans, assessments] = await Promise.all([
    loadPharmacyContext(),
    listPharmacyMembersForSelect(),
    listIncidents(),
    listCqiPlans(),
    listSafetySelfAssessments(),
  ])

  const openPlansCount = plans.filter(
    (p) => p.status === "open" || p.status === "in_progress",
  ).length
  const latestSsa = assessments.find((a) => a.status === "completed")

  return (
    <PageShell title="New CQI Meeting">
      <CqiMeetingForm
        pharmacyName={pharmacyName ?? "Ontario Pharmacy"}
        members={members}
        incidents={incidents}
        openPlansCount={openPlansCount}
        latestSsaLabel={
          latestSsa?.nextDueDate ? `Next SSA due ${latestSsa.nextDueDate}` : "No completed SSA yet"
        }
      />
    </PageShell>
  )
}
