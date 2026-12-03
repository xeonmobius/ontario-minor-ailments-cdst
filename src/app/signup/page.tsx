import Link from "next/link"
import { getProfile } from "@/lib/auth-guards"
import { signOutForSignup } from "@/lib/auth-actions"
import { Button, buttonVariants } from "@/components/ui/button"
import { SignupForm } from "./signup-form"

export default async function SignupPage() {
  const profile = await getProfile()

  if (profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">
              You&apos;re signed in as {profile.fullName}.
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              Sign out first before creating a new pharmacy account.
            </p>
          </div>
          <div className="space-y-3">
            <form action={signOutForSignup}>
              <Button type="submit" size="lg" className="h-12 w-full text-base">
                Sign out and create a new account
              </Button>
            </form>
            <Link
              href="/assess"
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className: "h-12 w-full text-base",
              })}
            >
              Go back to your account
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return <SignupForm />
}
