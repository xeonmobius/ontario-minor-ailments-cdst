import { cache } from "react"
import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import type { Profile, PharmacyMemberRole } from "@/types"

export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  const [{ data }, { data: memberships }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, pharmacy_id, is_platform_admin, full_name, email, province, provincial_license, created_at")
      .eq("id", user.id)
      .single(),
    supabase
      .from("pharmacy_members")
      .select("pharmacy_id, role")
      .eq("user_id", user.id)
      .eq("is_active", true),
  ])

  if (!data) return null

  const activeRole = data.pharmacy_id
    ? ((memberships?.find((m) => m.pharmacy_id === data.pharmacy_id)?.role as PharmacyMemberRole) ?? null)
    : null

  return {
    id: data.id,
    pharmacyId: data.pharmacy_id,
    activeRole,
    isPlatformAdmin: data.is_platform_admin,
    fullName: data.full_name,
    email: data.email,
    province: data.province,
    provincialLicense: data.provincial_license,
    createdAt: data.created_at,
  }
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
