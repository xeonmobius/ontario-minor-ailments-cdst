import { RenewalWizard } from "@/components/adaptation/renewal-wizard"
import { PageShell } from "@/components/page-shell"
import { requireAuth } from "@/lib/auth-guards"
import { loadPharmacyDefaults } from "@/lib/pharmacy-context"

export default async function RenewPage() {
  const profile = await requireAuth()
  const pharmacyDefaults = await loadPharmacyDefaults(profile)

  return (
    <PageShell>
      <RenewalWizard pharmacy={pharmacyDefaults} />
    </PageShell>
  )
}
