import { AppShell } from "@/components/app-shell"
import { IncidentNav } from "@/components/incidents/incident-nav"
import { SsaTracker } from "@/components/incidents/ssa-tracker"
import { listSafetySelfAssessments } from "@/lib/incidents/queries"
import { loadPharmacyContext } from "@/lib/pharmacy-context"

export default async function SafetySelfAssessmentsPage() {
  const [{ profile, pharmacyName, memberships }, assessments] = await Promise.all([
    loadPharmacyContext(),
    listSafetySelfAssessments(),
  ])

  return (
    <AppShell
      title="Incident Reporting"
      subtitle="Biennial Safety Self-Assessments (ISMP MSSA & Pharmapod PSSA)"
      footer="Incident Reporting — For pharmacist & pharmacy technician use only"
      profile={profile}
      pharmacyName={pharmacyName}
      memberships={memberships}
    >
      <IncidentNav />
      <SsaTracker assessments={assessments} />
    </AppShell>
  )
}
