"use client"

import { useSyncExternalStore } from "react"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

const listeners = new Set<() => void>()
function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function keyFor(userId: string) {
  return `cdst:licence-nudge-dismissed:v1:${userId}`
}

function dismiss(userId: string) {
  window.localStorage.setItem(keyFor(userId), "1")
  listeners.forEach((fn) => fn())
}

/**
 * Contextual dashboard reminder when the pharmacist skipped entering their
 * OCP licence during onboarding. Hidden automatically once the licence is saved
 * or dismissed for this specific account.
 */
export function WelcomeCard({
  userId,
  hasLicence,
}: {
  userId: string
  hasLicence: boolean
}) {
  const dismissed = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(keyFor(userId)) === "1",
    () => true,
  )

  if (hasLicence || dismissed) return null

  return (
    <section
      aria-label="Finish account setup"
      className="mb-6 flex flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h2 className="text-base font-bold tracking-tight text-foreground">
          Add your OCP licence number
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          So your name and licence number print automatically on every prescription.
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-4">
        <button
          type="button"
          className="text-sm font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
          onClick={() => dismiss(userId)}
        >
          Dismiss
        </button>
        <Link href="/welcome" className={buttonVariants({ size: "lg" })}>
          Add licence
        </Link>
      </div>
    </section>
  )
}
