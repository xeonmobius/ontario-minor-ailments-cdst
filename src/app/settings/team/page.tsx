import { requireRole } from "@/lib/auth-guards"
import { createClient } from "@/lib/supabase/server"
import { PageShell } from "@/components/page-shell"
import { InviteForm } from "./invite-form"
import { TeamList } from "./team-list"

export default async function TeamPage() {
  const profile = await requireRole("owner")
  const supabase = await createClient()

  const [{ data: members }, { data: invitations }] = await Promise.all([
    supabase
      .from("pharmacy_members")
      .select("id, role, profiles(id, full_name, email)")
      .eq("pharmacy_id", profile.pharmacyId)
      .eq("is_active", true),
    supabase
      .from("invitations")
      .select("id, email, role, token, created_at, expires_at, accepted_at")
      .eq("pharmacy_id", profile.pharmacyId)
      .is("accepted_at", null),
  ])

  type ProfileShape = { full_name: string | null; email: string | null }
  const flatMembers = (members ?? []).map((m: { id: string; role: string; profiles: ProfileShape | ProfileShape[] | null }) => {
    const prof = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles
    return {
      id: m.id,
      full_name: prof?.full_name ?? "—",
      email: prof?.email ?? "—",
      role: m.role,
    }
  })

  return (
    <PageShell title="Manage Team" mainClassName="space-y-8">
      <InviteForm />
      <TeamList members={flatMembers} invitations={invitations ?? []} />
    </PageShell>
  )
}
