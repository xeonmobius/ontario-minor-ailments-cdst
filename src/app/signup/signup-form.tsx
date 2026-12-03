"use client"

import { ErrorBanner } from "@/components/error-banner"

import { useActionState } from "react"
import Link from "next/link"
import { signup } from "@/lib/auth-actions"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { ActionState } from "@/lib/action-state"

const legend = "text-sm font-semibold text-foreground"
const hint = "text-xs leading-relaxed text-muted-foreground"

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signup, null)

  if ((state as ActionState | null)?.success) {
    const firstName = (state as ActionState).firstName
    const email = (state as ActionState).email
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">
              {firstName ? `Check your email, ${firstName}.` : "Check your email."}
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              Open the link we sent{email ? <> to <strong className="text-foreground">{email}</strong></> : null} to confirm your account, then sign in.
            </p>
          </div>
          <Link href="/login" className={buttonVariants({ size: "lg", className: "w-full h-12 text-base" })}>
            Go to sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-start justify-center bg-background p-6 py-10 sm:items-center">
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Create your pharmacy account</h1>
          <p className="text-sm text-muted-foreground">
            About two minutes. You can run a first assessment straight after.
          </p>
        </div>

        {(state as ActionState | null)?.error && (
          <ErrorBanner>{(state as ActionState).error}</ErrorBanner>
        )}

        <form action={formAction} className="space-y-6">
          <fieldset className="space-y-4">
            <legend className={legend}>Beta access</legend>
            <div className="space-y-2">
              <Label htmlFor="accessCode">Access code</Label>
              <Input id="accessCode" name="accessCode" required autoComplete="off" />
              <p className={hint}>
                The CDST is in beta. Ask the pharmacist who invited you for a code.
              </p>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className={legend}>You</legend>
            <div className="space-y-2">
              <Label htmlFor="fullName">Full name</Label>
              <Input id="fullName" name="fullName" required autoComplete="name" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Work email</Label>
              <Input id="email" name="email" type="email" required autoComplete="email" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
              />
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className={legend}>Your pharmacy</legend>
            <p className={hint}>
              This prints at the top of every prescription and letter you sign.
            </p>
            <div className="space-y-2">
              <Label htmlFor="pharmacyName">Pharmacy name</Label>
              <Input id="pharmacyName" name="pharmacyName" required autoComplete="organization" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" name="address" required autoComplete="street-address" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input id="city" name="city" required autoComplete="address-level2" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="postalCode">Postal code</Label>
                <Input id="postalCode" name="postalCode" required autoComplete="postal-code" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" type="tel" required autoComplete="tel" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fax">Fax</Label>
                <Input id="fax" name="fax" type="tel" autoComplete="fax" />
              </div>
            </div>
          </fieldset>

          <div className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-3.5">
            <input
              id="acceptTerms"
              name="acceptTerms"
              type="checkbox"
              required
              className="mt-0.5 size-4 shrink-0 rounded border-input accent-primary"
            />
            <label htmlFor="acceptTerms" className="text-xs leading-relaxed text-muted-foreground">
              I agree to the{" "}
              <Link
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline underline-offset-4"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline underline-offset-4"
              >
                Privacy Policy
              </Link>
              . I understand that this tool is a clinical decision support aid only, and that as the
              licensed pharmacist I remain solely responsible and liable for all clinical assessments,
              PMS screening, and prescribing decisions.
            </label>
          </div>

          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="text-primary underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
