import Link from "next/link"

import { PageShell } from "@/components/page-shell"
import { buttonVariants } from "@/components/ui/button"
import { requireAuth } from "@/lib/auth-guards"
import { cn } from "@/lib/utils"

export const metadata = { title: "Welcome — CDST" }

const steps = [
  {
    title: "Add your licence number",
    body: "Your name and OCP number print on every prescription and letter you sign.",
  },
  {
    title: "Run one assessment with a pretend patient",
    body: "About three minutes. Uncomplicated UTI is a short one to start with.",
  },
  {
    title: "Print and sign",
    body: "Both documents come out filled. Sign them with a pen and keep the prescriber notification for the fax.",
  },
]

export default async function WelcomePage() {
  const profile = await requireAuth()
  const hasLicence = Boolean(profile.provincialLicense)
  const firstName = profile.fullName.split(" ")[0]

  return (
    <PageShell title="Welcome">
      <div className="max-w-xl space-y-8">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {firstName ? `${firstName}, your ` : "Your "}account is ready.
          </h2>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            Three things before your first patient. The second one is the one that matters.
          </p>
        </div>

        <ol className="space-y-6">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span
                className={cn(
                  "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                  i === 0 && hasLicence
                    ? "bg-primary text-primary-foreground"
                    : "border border-border text-muted-foreground",
                )}
                aria-hidden
              >
                {i === 0 && hasLicence ? "✓" : i + 1}
              </span>
              <div className="space-y-2">
                <h3 className="text-lg font-bold leading-tight tracking-tight">{s.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                <p>
                  {i === 0 ? (
                    hasLicence ? (
                      <span className="text-sm font-medium text-primary">Done</span>
                    ) : (
                      <Link
                        href="/settings/profile"
                        className="text-sm font-medium text-primary underline underline-offset-4"
                      >
                        Add it now
                      </Link>
                    )
                  ) : i === 1 ? (
                    <Link
                      href="/assess/uti"
                      className={cn(buttonVariants({ size: "lg" }), "mt-1")}
                    >
                      Start with UTI
                    </Link>
                  ) : null}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap items-center gap-4 border-t pt-6">
          <Link href="/assess" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Go to the dashboard
          </Link>
          <p className="text-sm text-muted-foreground">
            You can come back here from the dashboard until it feels familiar.
          </p>
        </div>
      </div>
    </PageShell>
  )
}
