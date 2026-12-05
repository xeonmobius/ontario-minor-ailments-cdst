"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"

export function TeamList({
  members,
  invitations,
}: {
  members: { id: string; full_name: string; email: string; role: string }[]
  invitations: {
    id: string
    email: string
    role?: string | null
    token?: string | null
    created_at: string
    expires_at: string
    accepted_at: string | null
  }[]
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null)

  async function handleCopyLink(invId: string, token: string) {
    const url = `${window.location.origin}/invite/${token}`
    await navigator.clipboard.writeText(url)
    setCopiedId(invId)
    setTimeout(() => setCopiedId((prev) => (prev === invId ? null : prev)), 2000)
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-semibold mb-2">Team Members</h2>
        <div className="divide-y rounded-lg border">
          {members.map((m) => (
            <div key={m.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="text-sm font-medium">{m.full_name}</p>
                <p className="text-xs text-muted-foreground">{m.email}</p>
              </div>
              <span className="text-xs bg-muted px-2 py-1 rounded capitalize">{m.role}</span>
            </div>
          ))}
          {members.length === 0 && (
            <p className="px-4 py-3 text-sm text-muted-foreground">No members yet.</p>
          )}
        </div>
      </div>

      {invitations.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold mb-2">Pending Invitations</h2>
          <div className="divide-y rounded-lg border">
            {invitations.map((inv) => (
              <div key={inv.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm">{inv.email}</p>
                    {inv.role ? (
                      <span className="text-xs bg-muted px-2 py-0.5 rounded capitalize">
                        {inv.role}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Expires {new Date(inv.expires_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {inv.token ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => handleCopyLink(inv.id, inv.token!)}
                    >
                      {copiedId === inv.id ? (
                        <>
                          <Check className="size-3" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="size-3" />
                          Copy invite link
                        </>
                      )}
                    </Button>
                  ) : null}
                  <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                    Pending
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
