import { AppShell } from "@/components/app-shell"
import { CqiPlanManager } from "@/components/incidents/cqi-plan-manager"
import { IncidentNav } from "@/components/incidents/incident-nav"
import {
  listCqiPlans,
  listIncidents,
  listPharmacyMembersForSelect,
} from "@/lib/incidents/queries"
import { loadPharmacyContext } from "@/lib/pharmacy-context"

export default async function CqiPlansPage() {
  const [{ profile, pharmacyName, memberships }, plans, members, incidents] =
    await Promise.all([
      loadPharmacyContext(),
      listCqiPlans(),
      listPharmacyMembersForSelect(),
      listIncidents(),
    ])

  return (
    <AppShell
      title="Incident Reporting"
      subtitle="Continuous Quality Improvement (CQI) action plans"
      footer="Incident Reporting — For pharmacist & pharmacy technician use only"
      profile={profile}
      pharmacyName={pharmacyName}
      memberships={memberships}
    >
      <IncidentNav />
      <CqiPlanManager plans={plans} members={members} incidents={incidents} />
    </AppShell>
  )
}
