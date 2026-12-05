import { PageShell } from "@/components/page-shell"
import { IncidentForm } from "@/components/incidents/incident-form"
import { requireAuth } from "@/lib/auth-guards"

export default async function NewIncidentPage() {
  await requireAuth()

  return (
    <PageShell title="Record Event">
      <IncidentForm />
    </PageShell>
  )
}
