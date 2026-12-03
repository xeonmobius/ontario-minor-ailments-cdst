import { createClient } from "@/lib/supabase/server"
import { requireAuth } from "@/lib/auth-guards"
import { OnboardingFlow } from "./onboarding-flow"

export const metadata = { title: "Welcome — CDST" }

export default async function WelcomePage() {
  const profile = await requireAuth()
  const firstName = profile.fullName.trim().split(/\s+/)[0] ?? ""

  let pharmacy = null
  if (profile.pharmacyId) {
    const supabase = await createClient()
    const { data } = await supabase
      .from("pharmacies")
      .select("name, address, city, province, postal_code, phone, fax")
      .eq("id", profile.pharmacyId)
      .single()

    if (data) {
      pharmacy = {
        name: data.name,
        address: data.address,
        city: data.city,
        province: data.province,
        postalCode: data.postal_code,
        phone: data.phone,
        fax: data.fax,
      }
    }
  }

  return (
    <OnboardingFlow
      firstName={firstName}
      fullName={profile.fullName}
      initialLicence={profile.provincialLicense ?? ""}
      pharmacy={pharmacy}
    />
  )
}
