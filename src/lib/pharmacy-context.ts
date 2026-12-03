import { createClient } from "@/lib/supabase/server"
import { requireAuth } from "@/lib/auth-guards"
import type { PharmacyDefaults, PharmacyMember, Profile } from "@/types"

/**
 * Shared loader for clinical workflow wizards: resolves the pharmacist's
 * active pharmacy row and profile credentials into PharmacyDefaults.
 */
export async function loadPharmacyDefaults(
  profile: Profile,
): Promise<PharmacyDefaults | null> {
  if (!profile.pharmacyId) return null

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
 */
export async function loadPharmacyContext(): Promise<{
  profile: Awaited<ReturnType<typeof requireAuth>>
  pharmacyName: string | null
  memberships: PharmacyMember[]
}> {
  const profile = await requireAuth()
  const supabase = await createClient()

  let pharmacyName: string | null = null
  let memberships: PharmacyMember[] = []

  if (profile.pharmacyId) {
    // Both queries are independent — run them in parallel (each is a network
    // round trip to Supabase; sequential awaiting doubles the wait).
    const [pharmRes, memberRes] = await Promise.all([
      supabase.from("pharmacies").select("name").eq("id", profile.pharmacyId).single(),
      supabase
        .from("pharmacy_members")
        .select("id, user_id, pharmacy_id, role, is_active, created_at, pharmacies(name)")
        .eq("user_id", profile.id)
        .eq("is_active", true),
    ])
    pharmacyName = pharmRes.data?.name ?? null

    memberships = (memberRes.data ?? []).map((row: Record<string, unknown>) => ({
      id: String(row.id),
      userId: String(row.user_id),
      pharmacyId: String(row.pharmacy_id),
      role: row.role as PharmacyMember["role"],
      isActive: Boolean(row.is_active),
      createdAt: String(row.created_at),
      pharmacyName: (row.pharmacies as { name?: string } | null)?.name,
    }))
  }

  return { profile, pharmacyName, memberships }
}
