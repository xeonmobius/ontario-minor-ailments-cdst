import { AdaptationWizard } from "@/components/adaptation/adaptation-wizard"
import { PageShell } from "@/components/page-shell"
import { requireAuth } from "@/lib/auth-guards"
import { loadPharmacyDefaults } from "@/lib/pharmacy-context"

export default async function AdaptPage() {
  const profile = await requireAuth()
  const pharmacyDefaults = await loadPharmacyDefaults(profile)

  return (
    <PageShell>
      <AdaptationWizard pharmacy={pharmacyDefaults} />
    </PageShell>
  )
}
