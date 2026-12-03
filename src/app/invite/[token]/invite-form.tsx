"use client"

import { ErrorBanner } from "@/components/error-banner"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { signupWithInvite } from "@/lib/auth-actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function InviteForm({ token }: { token: string }) {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setError(null)
    formData.set("token", token)
    const result = await signupWithInvite(formData)
    if (result?.error) {
      setError(result.error)
      setLoading(false)
    } else {
      router.push("/assess")
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Join your pharmacy</h1>
          <p className="text-sm text-muted-foreground">
            Create your pharmacist account
          </p>
        </div>

        {error && (
          <ErrorBanner>
            {error}
          </ErrorBanner>
        )}

        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Full Name</Label>
            <Input id="fullName" name="fullName" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" required minLength={6} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="provincialLicense">Provincial License</Label>
            <Input id="provincialLicense" name="provincialLicense" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="province">Province</Label>
            <Input id="province" name="province" defaultValue="Ontario" required />
          </div>
          <div className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-3">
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

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating account..." : "Create account"}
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
