"use client"

import { ErrorBanner } from "@/components/error-banner"

import { useActionState } from "react"
import Link from "next/link"
import { signup } from "@/lib/auth-actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { ActionState } from "@/lib/action-state"

const legend = "text-sm font-semibold text-foreground"
const hint = "text-xs leading-relaxed text-muted-foreground"

export default function SignupPage() {
  const [state, formAction, pending] = useActionState(signup, null)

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
