"use client"

import { ErrorBanner } from "@/components/error-banner"

import { useState } from "react"
import { createInvitation } from "@/lib/auth-actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function InviteForm() {
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<"pharmacist" | "technician" | "relief">("pharmacist")
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setMessage(null)
    const result = await createInvitation(formData)
    if (result?.error) {
      setError(result.error)
    } else {
      setMessage("Invitation created. Share the invite link with the team member.")
      setEmail("")
    }
  }

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold">Invite Team Member</h2>
      {error && <ErrorBanner>{error}</ErrorBanner>}
      {message && (
        <div className="rounded-md bg-primary/10 p-3 text-sm text-primary">{message}</div>
      )}
      <form action={handleSubmit} className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1 space-y-1">
          <Label htmlFor="email" className="sr-only">
            Email
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="staff@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="invite-role" className="sr-only">
            Role
          </Label>
          <select
            id="invite-role"
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value as typeof role)}
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
          >
            <option value="pharmacist">Pharmacist</option>
            <option value="technician">Pharmacy Technician</option>
            <option value="relief">Relief Staff</option>
          </select>
        </div>
        <Button type="submit">Invite</Button>
      </form>
    </div>
  )
}
