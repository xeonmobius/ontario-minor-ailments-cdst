import { MedsCheckWizard } from "@/components/medscheck/medscheck-wizard"
import { PageShell } from "@/components/page-shell"
import { requireAuth } from "@/lib/auth-guards"
import { createClient } from "@/lib/supabase/server"
import type { PharmacyDefaults } from "@/types"

export default async function MedsCheckPage() {
  const profile = await requireAuth()

  const supabase = await createClient()
  const { data: pharmacy } = await supabase
    .from("pharmacies")
    .select("name, address, city, province, postal_code, phone, fax")
    .eq("id", profile.pharmacyId)
    .single()

  const pharmacyDefaults: PharmacyDefaults | null = pharmacy
    ? {
        pharmacyName: pharmacy.name,
        address: pharmacy.address,
        city: pharmacy.city,
        province: pharmacy.province,
        postalCode: pharmacy.postal_code,
        phone: pharmacy.phone,
        fax: pharmacy.fax ?? "",
        pharmacistName: profile.fullName ?? "",
        provincialLicense: profile.provincialLicense ?? "",
        registrationNumber: "",
      }
    : null

  return (
    <PageShell>
      <MedsCheckWizard pharmacy={pharmacyDefaults} />
    </PageShell>
  )
}
