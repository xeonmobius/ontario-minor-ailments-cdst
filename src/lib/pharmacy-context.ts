import { cache } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getAuthContext, type AuthContext } from "@/lib/auth-guards"
import type { PharmacyDefaults, Profile } from "@/types"

/**
 * Shared loader for clinical workflow wizards: resolves the pharmacist's
 * active pharmacy row and profile credentials into PharmacyDefaults.
 */
export async function loadPharmacyDefaults(
  profile: Profile,
): Promise<PharmacyDefaults | null> {
  if (!profile.pharmacyId) return null

  const ctx = await getAuthContext()
  if (ctx?.profile.id === profile.id && ctx.pharmacyDefaults) {
    return ctx.pharmacyDefaults
  }

  const supabase = await createClient()
  const { data: pharmacy } = await supabase
    .from("pharmacies")
    .select("name, address, city, province, postal_code, phone, fax, accreditation_number")
    .eq("id", profile.pharmacyId)
    .single()

  if (!pharmacy) return null

  return {
    pharmacyName: pharmacy.name,
    address: pharmacy.address,
    city: pharmacy.city,
    province: pharmacy.province,
    postalCode: pharmacy.postal_code,
    phone: pharmacy.phone,
    fax: pharmacy.fax ?? "",
    pharmacistName: profile.fullName ?? "",
    provincialLicense: profile.provincialLicense ?? "",
    registrationNumber: pharmacy.accreditation_number ?? "",
  }
}

/**
 * Shared loader for AppShell surfaces: the active profile plus the session
 * user's active pharmacy memberships (drives the PharmacyBadge switcher).
 * Reuses the request-cached auth context so AppShell pages pay no extra DB round-trip.
 */
export const loadPharmacyContext = cache(async (): Promise<AuthContext> => {
  const ctx = await getAuthContext()
  if (!ctx) redirect("/login")
  return ctx
})
