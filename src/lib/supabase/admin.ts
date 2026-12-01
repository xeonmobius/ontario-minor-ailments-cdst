import { createClient as createSupabaseClient } from "@supabase/supabase-js"

/**
 * Service-role client for trusted server-only contexts: the Polar webhook
 * sync is the only caller. No cookies — webhooks have no session. The DB
 * trigger on pharmacies.subscription_tier rejects anything but service_role,
 * so billing tier writes MUST go through this client.
 */
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )
}

/**
 * Give a pharmacy that signed up with the beta code full access for the
 * length of the beta, bypassing Polar. Service-role only: the tier trigger
 * rejects writes from any other role.
 */
export async function grantBetaAccess(pharmacyId: string) {
  const admin = createAdminClient()
  const { error } = await admin
    .from("pharmacies")
    .update({ subscription_tier: "pro", subscription_status: "beta" })
    .eq("id", pharmacyId)
  // A status constraint we can't see from here must not leave the pharmacy locked.
  if (error) {
    await admin.from("pharmacies").update({ subscription_tier: "pro" }).eq("id", pharmacyId)
  }
}
