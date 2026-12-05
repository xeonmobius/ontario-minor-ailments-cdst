import { cache } from "react"
import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import type { PharmacyDefaults, Profile, PharmacyMember, PharmacyMemberRole } from "@/types"

export interface AuthContext {
  profile: Profile
  pharmacyName: string | null
  memberships: PharmacyMember[]
  pharmacyDefaults: PharmacyDefaults | null
}

interface JoinedPharmacyRow {
  name: string
  address: string
  city: string
  province: string
  postal_code: string
  phone: string
  fax: string | null
  accreditation_number: string | null
}

export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  const supabase = await createClient()
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims()
  const userId = !claimsError ? claimsData?.claims?.sub : undefined

  if (!userId) return null

  const [{ data }, { data: memberRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, pharmacy_id, is_platform_admin, full_name, email, province, provincial_license, created_at, pharmacies(name, address, city, province, postal_code, phone, fax, accreditation_number)")
      .eq("id", userId)
      .single(),
    supabase
      .from("pharmacy_members")
      .select("id, user_id, pharmacy_id, role, is_active, created_at, pharmacies(name)")
      .eq("user_id", userId)
      .eq("is_active", true),
  ])

  if (!data) return null

  const memberships: PharmacyMember[] = (memberRows ?? []).map((row: Record<string, unknown>) => ({
    id: String(row.id),
    userId: String(row.user_id),
    pharmacyId: String(row.pharmacy_id),
    role: row.role as PharmacyMemberRole,
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    pharmacyName: (row.pharmacies as { name?: string } | null)?.name,
  }))

  const activeRole = data.pharmacy_id
    ? (memberships.find((m) => m.pharmacyId === data.pharmacy_id)?.role ?? null)
    : null

  const rawPharmacy = (Array.isArray(data.pharmacies) ? data.pharmacies[0] : data.pharmacies) as JoinedPharmacyRow | null | undefined

  const pharmacyName =
    rawPharmacy?.name ??
    memberships.find((m) => m.pharmacyId === data.pharmacy_id)?.pharmacyName ??
    null

  const pharmacyDefaults: PharmacyDefaults | null =
    data.pharmacy_id && rawPharmacy
      ? {
          pharmacyName: rawPharmacy.name,
          address: rawPharmacy.address,
          city: rawPharmacy.city,
          province: rawPharmacy.province,
          postalCode: rawPharmacy.postal_code,
          phone: rawPharmacy.phone,
          fax: rawPharmacy.fax ?? "",
          pharmacistName: data.full_name ?? "",
          provincialLicense: data.provincial_license ?? "",
          registrationNumber: rawPharmacy.accreditation_number ?? "",
        }
      : null

  return {
    profile: {
      id: data.id,
      pharmacyId: data.pharmacy_id,
      activeRole,
      isPlatformAdmin: data.is_platform_admin,
      fullName: data.full_name,
      email: data.email,
      province: data.province,
      provincialLicense: data.provincial_license,
      createdAt: data.created_at,
    },
    pharmacyName,
    memberships,
    pharmacyDefaults,
  }
})

export const getProfile = cache(async (): Promise<Profile | null> => {
  const ctx = await getAuthContext()
  return ctx?.profile ?? null
})

export async function requireAuth(): Promise<Profile> {
  const profile = await getProfile()
  if (!profile) redirect("/login")
  return profile
}

export async function requireRole(...roles: PharmacyMemberRole[]): Promise<Profile> {
  const profile = await requireAuth()
  if (profile.isPlatformAdmin) return profile
  if (!profile.activeRole || !roles.includes(profile.activeRole)) redirect("/assess")
  return profile
}

export async function requirePlatformAdmin(): Promise<Profile> {
  const profile = await requireAuth()
  if (!profile.isPlatformAdmin) redirect("/assess")
  return profile
}
