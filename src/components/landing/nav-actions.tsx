"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"

/**
 * Account links for the landing nav. The page is static, so whether the
 * visitor is signed in is read in the browser from the stored session
 * (no network request) and the links swap once it is known.
 */
export function NavActions() {
  const [signedIn, setSignedIn] = useState(false)

  useEffect(() => {
    let alive = true
    createClient()
      .auth.getSession()
      .then(({ data }) => {
        if (alive) setSignedIn(Boolean(data.session))
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  if (signedIn) {
    return (
      <Link href="/assess" className={buttonVariants({ className: "h-11 px-4 sm:h-9" })}>
        Open the app
      </Link>
    )
  }

  return (
    <>
      <Link
        href="/login"
        className="hidden text-sm font-medium underline-offset-4 hover:underline sm:block"
      >
        Sign in
      </Link>
      <Link href="/signup" className={buttonVariants({ className: "h-11 px-4 sm:h-9" })}>
        Create account
      </Link>
    </>
  )
}
