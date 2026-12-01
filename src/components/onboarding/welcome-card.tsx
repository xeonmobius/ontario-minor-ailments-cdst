"use client"

import { useSyncExternalStore } from "react"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

const KEY = "cdst:onboarding-dismissed"

/** Dashboard nudge to the welcome checklist, until the pharmacist dismisses it. */
const listeners = new Set<() => void>()
function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
function readDismissed() {
  return window.localStorage.getItem(KEY) === "1"
}
function dismiss() {
  window.localStorage.setItem(KEY, "1")
  listeners.forEach((fn) => fn())
}

/** Dashboard nudge to the welcome checklist, until the pharmacist dismisses it. */
export function WelcomeCard() {
  // Server snapshot is "dismissed" so the card appears only once the browser knows.
  const dismissed = useSyncExternalStore(subscribe, readDismissed, () => true)

  if (dismissed) return null

  return (
    <section
      aria-label="Getting started"
      className="mb-6 flex flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h2 className="text-lg font-bold tracking-tight">First time here?</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Run one assessment with a pretend patient and print the two documents. About three minutes.
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          className="text-sm font-medium text-muted-foreground underline underline-offset-4"
          onClick={dismiss}
        >
          Dismiss
        </button>
        <Link href="/welcome" className={buttonVariants({ size: "lg" })}>
          Show me
        </Link>
      </div>
    </section>
  )
}
