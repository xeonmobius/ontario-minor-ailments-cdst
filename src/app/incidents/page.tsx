import { AppShell } from "@/components/app-shell"
import { IncidentList } from "@/components/incidents/incident-list"
import { IncidentNav } from "@/components/incidents/incident-nav"
import { listIncidents } from "@/lib/incidents/queries"
import { loadPharmacyContext } from "@/lib/pharmacy-context"

export default async function IncidentsPage() {
  const [{ profile, pharmacyName, memberships }, incidents] = await Promise.all([
    loadPharmacyContext(),
    listIncidents(),
  ])

  return (
    <AppShell
      title="Incident Reporting"
      subtitle="OCP AIMS medication safety & quality improvement"
      footer="Incident Reporting — For pharmacist & pharmacy technician use only"
      profile={profile}
      pharmacyName={pharmacyName}
      memberships={memberships}
    >
      <IncidentNav />
      <IncidentList incidents={incidents} isOwner={profile.activeRole === "owner"} />
    </AppShell>
  )
}
