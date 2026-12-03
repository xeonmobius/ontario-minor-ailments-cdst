import { MedsCheckWizard } from "@/components/medscheck/medscheck-wizard"
import { PageShell } from "@/components/page-shell"
import { requireAuth } from "@/lib/auth-guards"
import { loadPharmacyDefaults } from "@/lib/pharmacy-context"

export default async function MedsCheckPage() {
  const profile = await requireAuth()
  const pharmacyDefaults = await loadPharmacyDefaults(profile)

  return (
    <PageShell>
      <MedsCheckWizard pharmacy={pharmacyDefaults} />
    </PageShell>
  )
}
