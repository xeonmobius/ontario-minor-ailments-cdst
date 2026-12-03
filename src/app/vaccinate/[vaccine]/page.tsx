import { notFound } from "next/navigation"
import { getVaccineByVaccineId } from "@/lib/vaccines/catalog"
import { VaccinationWizard } from "@/components/vaccination/vaccination-wizard"
import { PageShell } from "@/components/page-shell"
import { requireAuth } from "@/lib/auth-guards"
import { loadPharmacyDefaults } from "@/lib/pharmacy-context"

export default async function VaccinateWizardPage({
  params,
}: {
  params: Promise<{ vaccine: string }>
}) {
  const profile = await requireAuth()
  const { vaccine: vaccineId } = await params
  const vaccine = getVaccineByVaccineId(vaccineId)

  if (!vaccine) {
    notFound()
  }

  const pharmacyDefaults = await loadPharmacyDefaults(profile)

  return (
    <PageShell>
      <VaccinationWizard vaccine={vaccine} pharmacy={pharmacyDefaults} />
    </PageShell>
  )
}
