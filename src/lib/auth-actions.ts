"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { logAuditEvent } from "@/lib/audit-actions"
import { createAdminClient, grantBetaAccess } from "@/lib/supabase/admin"
import { BETA_CLOSED, BETA_CODE_WRONG, betaAccessConfigured, betaCodeMatches } from "@/lib/beta-access"
import { hasAcceptedTerms, LEGAL_VERSION, TERMS_REQUIRED_ERROR } from "@/lib/legal"
import type { ActionState } from "@/lib/action-state"

export async function login(_prev: ActionState | null, formData: FormData) {
  const supabase = await createClient()
  const email = formData.get("email") as string
  const password = formData.get("password") as string

  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    await logAuditEvent("auth.login_failed")
    return { error: error.message }
  }

  await logAuditEvent("auth.login")
  revalidatePath("/", "layout")
  redirect("/assess")
}

export async function signup(_prev: ActionState | null, formData: FormData) {
  const supabase = await createClient()
  const email = formData.get("email") as string
  const password = formData.get("password") as string
  const fullName = formData.get("fullName") as string
  const pharmacyName = formData.get("pharmacyName") as string
  const address = formData.get("address") as string
  const city = formData.get("city") as string
  const postalCode = formData.get("postalCode") as string
  const phone = formData.get("phone") as string
  const fax = (formData.get("fax") as string) || null

  // Checked before anything is created: no account without a valid beta code.
  if (!betaCodeMatches((formData.get("accessCode") as string) ?? "")) {
    return { error: betaAccessConfigured() ? BETA_CODE_WRONG : BETA_CLOSED }
  }

  if (!hasAcceptedTerms(formData)) {
    return { error: TERMS_REQUIRED_ERROR }
  }

  // Clear any existing browser session first so a previously signed-in user
  // never bleeds into the new account's onboarding if email confirmation is on.
  await supabase.auth.signOut()

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://cdst-app.vercel.app").replace(/\/$/, "")
  const termsAcceptedAt = new Date().toISOString()

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback?next=/welcome`,
      data: {
        full_name: fullName,
        role: "owner",
        pharmacy_name: pharmacyName,
        address,
        city,
        province: "Ontario",
        postal_code: postalCode,
        phone,
        fax,
        terms_version: LEGAL_VERSION,
        terms_accepted_at: termsAcceptedAt,
      },
    },
  })

  if (authError) {
    return { error: authError.message }
  }

  if (authData.user) {
    // Provision via service-role so this works even when email confirmation is
    // enabled and authData.session is null.
    const admin = createAdminClient()

    const { data: existingProfile } = await admin
      .from("profiles")
      .select("pharmacy_id")
      .eq("id", authData.user.id)
      .maybeSingle()

    let pharmacyId = existingProfile?.pharmacy_id ?? null

    if (!pharmacyId) {
      const { data: newPharmacy, error: pharmacyError } = await admin
        .from("pharmacies")
        .insert({
          name: pharmacyName,
          address,
          city,
          province: "Ontario",
          postal_code: postalCode,
          phone,
          fax,
          created_by: authData.user.id,
          subscription_status: "inactive",
          subscription_tier: "basic",
        })
        .select("id")
        .single()

      if (pharmacyError || !newPharmacy) {
        return { error: pharmacyError?.message || "Failed to create pharmacy." }
      }
      pharmacyId = newPharmacy.id
    }

    // Membership must exist before the profiles upsert: the privilege guard
    // (critical fix 2, 2026-11-05) validates pharmacy_id against active
    // memberships.
    const { error: memberError } = await admin
      .from("pharmacy_members")
      .upsert(
        {
          user_id: authData.user.id,
          pharmacy_id: pharmacyId,
          role: "owner",
        },
        { onConflict: "user_id,pharmacy_id" },
      )

    if (memberError) {
      return { error: memberError.message }
    }

    const { error: profileError } = await admin.from("profiles").upsert({
      id: authData.user.id,
      pharmacy_id: pharmacyId,
      full_name: fullName,
      email,
      province: "Ontario",
    })

    if (profileError) {
      return { error: profileError.message }
    }

    await grantBetaAccess(pharmacyId)
  }

  await logAuditEvent("auth.signup", { pharmacy_name: pharmacyName, terms_version: LEGAL_VERSION })
  revalidatePath("/", "layout")

  if (!authData.session) {
    const firstName = fullName.trim().split(/\s+/)[0] || undefined
    return { success: true, email, firstName }
  }

  redirect("/welcome")
}

export async function saveLicenceNumber(_prev: ActionState | null, formData: FormData) {
  const licence = ((formData.get("provincialLicense") as string) ?? "").trim()
  if (!licence) {
    return { error: "Please enter your OCP licence number." }
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: "Not signed in." }
  }

  const { error } = await supabase
    .from("profiles")
    .update({ provincial_license: licence })
    .eq("id", user.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath("/welcome")
  revalidatePath("/assess")
  return { success: true }
}

export async function signOutForSignup() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath("/", "layout")
  redirect("/signup")
}

export async function signupWithInvite(formData: FormData) {
  if (!hasAcceptedTerms(formData)) {
    return { error: TERMS_REQUIRED_ERROR }
  }

  const supabase = await createClient()
  const email = formData.get("email") as string
  const password = formData.get("password") as string
  const fullName = formData.get("fullName") as string
  const provincialLicense = formData.get("provincialLicense") as string
  const province = formData.get("province") as string
  const token = formData.get("token") as string

  // Invitations are RLS-locked to pharmacy members (critical fix 3,
  // 2026-11-05): the accepting user isn't a member yet, so validation goes
  // through the SECURITY DEFINER RPC instead of a direct table read.
  const { data: inviteRow, error: inviteError } = await supabase
    .rpc("validate_invitation", { p_token: token })
    .maybeSingle()
  const invite = inviteRow as {
    pharmacy_id: string
    email: string
    role?: string | null
    expires_at: string
    accepted_at: string | null
  } | null

  if (inviteError || !invite) {
    return { error: "Invalid or expired invitation." }
  }

  if (invite.accepted_at) {
    return { error: "This invitation has already been used." }
  }

  if (new Date(invite.expires_at) < new Date()) {
    return { error: "This invitation has expired." }
  }

  if (invite.email.toLowerCase() !== email.toLowerCase()) {
    return { error: "Email does not match the invitation." }
  }

  const inviteRole =
    invite.role === "technician" || invite.role === "relief" ? invite.role : "pharmacist"

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        role: inviteRole,
        provincial_license: provincialLicense,
        province,
        pharmacy_id: invite.pharmacy_id,
        invite_token: token,
        terms_version: LEGAL_VERSION,
        terms_accepted_at: new Date().toISOString(),
      },
    },
  })

  if (authError) {
    return { error: authError.message }
  }

  if (authData.user) {
    // Membership must exist before the profiles upsert (see signup above).
    await supabase.from("pharmacy_members").insert({
      user_id: authData.user.id,
      pharmacy_id: invite.pharmacy_id,
      role: inviteRole,
    })
    await supabase.from("profiles").upsert({
      id: authData.user.id,
      pharmacy_id: invite.pharmacy_id,
      full_name: fullName,
      email,
      province,
      provincial_license: provincialLicense,
    })
    // Acceptance is an RPC — no user-role UPDATE policy exists on
    // invitations anymore.
    await supabase.rpc("accept_invitation", { p_token: token, p_email: email })
  }

  revalidatePath("/", "layout")
  return { success: true }
}

export async function logout() {
  const supabase = await createClient()
  await logAuditEvent("auth.logout")
  await supabase.auth.signOut()
  revalidatePath("/", "layout")
  redirect("/login")
}

export async function createInvitation(formData: FormData) {
  const supabase = await createClient()
  const email = formData.get("email") as string
  const rawRole = String(formData.get("role") ?? "pharmacist")
  const role =
    rawRole === "technician" || rawRole === "relief" ? rawRole : "pharmacist"
  const { data: profile } = await supabase
    .from("profiles")
    .select("pharmacy_id")
    .eq("id", (await supabase.auth.getUser()).data.user?.id)
    .single()

  if (!profile?.pharmacy_id) {
    return { error: "No active pharmacy." }
  }

  const { data: membership } = await supabase
    .from("pharmacy_members")
    .select("role")
    .eq("user_id", (await supabase.auth.getUser()).data.user?.id)
    .eq("pharmacy_id", profile.pharmacy_id)
    .eq("is_active", true)
    .single()

  if (!membership || membership.role !== "owner") {
    return { error: "Only owners can invite team members." }
  }

  const token = crypto.randomUUID()
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

  const { error } = await supabase.from("invitations").insert({
    pharmacy_id: profile.pharmacy_id,
    email,
    role,
    token,
    expires_at: expiresAt,
    created_by: (await supabase.auth.getUser()).data.user?.id,
  })

  if (error) {
    return { error: error.message }
  }

  await logAuditEvent("team.invite_created", { invite_email: email })
  revalidatePath("/settings/team")
  return { success: true }
}

export async function forgotPassword(_prev: ActionState | null, formData: FormData) {
  const supabase = await createClient()
  const email = formData.get("email") as string

  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/reset-password`,
  })

  return { success: true }
}

export async function resetPassword(_prev: ActionState | null, formData: FormData) {
  const password = formData.get("password") as string
  const confirmPassword = formData.get("confirmPassword") as string

  if (password !== confirmPassword) {
    return { error: "Passwords do not match" }
  }

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters" }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })

  if (error) {
    return { error: error.message }
  }

  await logAuditEvent("auth.password_change", { method: "reset_link" })
  return { success: true }
}

export async function changePassword(_prev: ActionState | null, formData: FormData) {
  const currentPassword = formData.get("currentPassword") as string
  const password = formData.get("password") as string
  const confirmPassword = formData.get("confirmPassword") as string

  if (password !== confirmPassword) {
    return { error: "Passwords do not match" }
  }

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters" }
  }

  const supabase = await createClient()
  const { data: userData } = await supabase.auth.getUser()

  if (!userData.user?.email) {
    return { error: "Not authenticated" }
  }

  const { error: reAuthError } = await supabase.auth.signInWithPassword({
    email: userData.user.email,
    password: currentPassword,
  })

  if (reAuthError) {
    return { error: "Current password is incorrect" }
  }

  const { error } = await supabase.auth.updateUser({ password })

  if (error) {
    return { error: error.message }
  }

  await logAuditEvent("auth.password_change", { method: "settings" })
  return { success: true }
}

export async function changeEmail(_prev: ActionState | null, formData: FormData) {
  const email = formData.get("email") as string
  const currentPassword = formData.get("currentPassword") as string

  const supabase = await createClient()
  const { data: userData } = await supabase.auth.getUser()

  if (!userData.user?.email) {
    return { error: "Not authenticated" }
  }

  if (email === userData.user.email) {
    return { error: "New email is the same as current email" }
  }

  const { error: reAuthError } = await supabase.auth.signInWithPassword({
    email: userData.user.email,
    password: currentPassword,
  })

  if (reAuthError) {
    return { error: "Current password is incorrect" }
  }

  const { error } = await supabase.auth.updateUser({ email })

  if (error) {
    return { error: error.message }
  }

  await logAuditEvent("auth.email_change", { old_email: userData.user.email, new_email: email })
  return { success: true }
}
