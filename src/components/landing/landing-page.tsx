import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { Desk } from "@/components/landing/desk"
import { NavActions } from "@/components/landing/nav-actions"
import { LetterSheet, PrescriptionSheet } from "@/components/landing/papers"
import { ailments } from "@/lib/ailments"
import { cn } from "@/lib/utils"

const account = buttonVariants({ className: "h-11 px-5 text-[15px]" })
const sectionTitle = "text-2xl font-bold tracking-tight"
const prose = "text-base leading-relaxed text-muted-foreground"

export function LandingPage() {
  return (
    <main className="flex min-h-svh flex-col bg-background text-foreground">
      <Nav />

      {/* First viewport: the two finished documents. */}
      <section
        aria-labelledby="offer"
        className="flex flex-col border-b border-border bg-[oklch(0.93_0.007_90)] lg:min-h-[calc(100svh-60px)]"
      >
        <div className="mx-auto w-full max-w-6xl px-6 pt-6 lg:px-12 lg:pt-6">
          <h1
            id="offer"
            className="max-w-3xl text-[28px] leading-[1.12] font-bold tracking-[-0.025em] sm:text-4xl"
          >
            Two documents, finished before the patient leaves the counter.
          </h1>
          <p className={cn(prose, "mt-3 max-w-2xl text-[15.5px]")}>
            A four-step assessment screens red flags and selects the treatment. The
            prescription and the letter to the patient’s doctor come out ready to print
            and sign.
          </p>
          <Link href="/signup" data-cta-phone className={cn(account, "mt-5 lg:hidden")}>
            Create your pharmacy account
          </Link>
        </div>

        <div className="mt-5 flex-1 overflow-hidden border-t border-[oklch(0.86_0.01_90)] lg:mt-3">
          <Desk rx={<PrescriptionSheet />} letter={<LetterSheet />} />
        </div>
        <p className="mt-1 px-6 text-center text-[13px] font-medium text-muted-foreground">
          Sample documents. Names and details are fictitious.
        </p>

        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-6 py-3 lg:px-12 lg:py-2.5">
          <p className="text-sm text-muted-foreground">
            In beta · sign-up by access code
          </p>
          <Link href="/signup" className={cn(account, "hidden lg:inline-flex")}>
            Create your pharmacy account
          </Link>
        </div>
      </section>

      <HowItWorks />
      <Included />
      <Privacy />
      <BetaAccess />
      <Footer />
    </main>
  )
}

function Nav() {
  return (
    <header className="sticky top-0 z-20 h-[60px] border-b border-border/60 bg-background/95 backdrop-blur">
      <nav aria-label="Main" className="mx-auto flex h-full w-full max-w-6xl items-center justify-between gap-6 px-6 lg:px-12">
        <Link href="/" className="text-sm font-bold tracking-tight whitespace-nowrap sm:text-[15px]">
          Ontario Minor Ailments CDST
        </Link>
        <div className="flex items-center gap-5">
          <div className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#how-it-works">How it works</a>
            <a href="#included">What’s included</a>
            <a href="#beta">Beta access</a>
          </div>
          <NavActions />
        </div>
      </nav>
    </header>
  )
}

const steps = [
  {
    n: "1",
    title: "Patient",
    body: "Name, date of birth and contact details. Allergies and current medications stay in your pharmacy system, where they already live.",
  },
  {
    n: "2",
    title: "Red flags",
    body: "One screen per ailment. A ticked red flag closes prescribing and turns the visit into a referral. It cannot be overridden.",
  },
  {
    n: "3",
    title: "Treatment",
    body: "The options from the clinical card, with first-line therapy marked and the sig written out for the one you choose.",
  },
  {
    n: "4",
    title: "Print and sign",
    body: "The prescription and the notification to the patient’s doctor, filled from the assessment. Sign them with a pen.",
  },
]

function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-20 border-t border-border">
      <div className="mx-auto w-full max-w-6xl px-6 py-16 lg:px-12 lg:py-24">
        <h2 id="how-title" className={sectionTitle}>
          Four steps, the same every time.
        </h2>
        <ol className="mt-10 grid gap-x-8 gap-y-10 border-t border-border pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <li key={s.n}>
              <div className="text-sm font-bold text-primary">{s.n}</div>
              <h3 className="mt-2 text-xl font-bold tracking-tight">{s.title}</h3>
              <p className={cn(prose, "mt-2 text-[15px]")}>{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

const services = [
  {
    name: "Minor ailments",
    status: "Live",
    body: "Assess, prescribe and document any of the 19 ailments in the regulation.",
  },
  {
    name: "MedsCheck Annual",
    status: "Beta",
    body: "The medication review, entered once. The four ministry forms come out filled.",
  },
  {
    name: "Renewal and adaptation",
    status: "Beta",
    body: "Renew a prescription within the College’s limits, or adapt the dose, form, regimen or route, with the rationale recorded.",
  },
]

function Included() {
  return (
    <section id="included" aria-labelledby="included-title" className="scroll-mt-20 border-t border-border bg-muted">
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 py-16 lg:grid-cols-[1fr_1fr] lg:px-12 lg:py-24">
        <div>
          <h2 id="included-title" className={sectionTitle}>
            What’s included
          </h2>
          <dl className="mt-8">
            {services.map((s) => (
              <div key={s.name} className="border-t border-border py-5 first:border-t-0 first:pt-0">
                <dt className="flex items-center gap-3">
                  <span className="text-lg font-bold tracking-tight">{s.name}</span>
                  <Status live={s.status === "Live"} />
                </dt>
                <dd className={cn(prose, "mt-1.5 text-[15px]")}>{s.body}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h3 className="text-lg font-bold tracking-tight">
            The 19 minor ailments
            <span className="ml-2 text-sm font-medium text-muted-foreground">
              O. Reg. 256/24
            </span>
          </h3>
          <ul className="mt-6 grid grid-cols-2 gap-x-8 text-[15px] leading-snug">
            {ailments.map((a, i) => (
              <li key={a.slug} className="flex gap-2 border-b border-border py-2">
                <span className="w-5 shrink-0 tabular-nums text-muted-foreground">{i + 1}</span>
                {a.name}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function Status({ live }: { live: boolean }) {
  return (
    <span
      className={cn(
        "rounded px-1.5 py-0.5 text-[11px] font-bold tracking-[0.06em] uppercase",
        live ? "bg-primary text-primary-foreground" : "border border-primary text-primary",
      )}
    >
      {live ? "Live" : "Beta"}
    </span>
  )
}

function Privacy() {
  return (
    <section aria-labelledby="privacy-title" className="border-t border-border">
      <div className="mx-auto w-full max-w-6xl px-6 py-16 lg:px-12 lg:py-24">
        <h2 id="privacy-title" className="max-w-3xl text-3xl leading-tight font-bold tracking-[-0.02em]">
          Nothing about your patients is kept.
        </h2>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
          <p className={prose}>
            The visit is processed in your browser. No patient information is stored on
            our servers, and the printed, signed document is the record.
          </p>
          <p className={prose}>
            Built to PHIPA requirements, with the regulation and College rules in the
            flow itself rather than in a document beside it.
          </p>
        </div>
      </div>
    </section>
  )
}

function BetaAccess() {
  return (
    <section id="beta" aria-labelledby="beta-title" className="scroll-mt-20 border-t border-border bg-muted">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-16 lg:flex-row lg:items-end lg:justify-between lg:px-12 lg:py-24">
        <div className="max-w-xl">
          <h2 id="beta-title" className={sectionTitle}>
            In beta, by access code
          </h2>
          <p className={cn(prose, "mt-4")}>
            A pharmacist already using it can give you a code. It takes about two minutes to
            create your pharmacy account, and there is no charge while the beta runs.
          </p>
        </div>
        <Link href="/signup" className={cn(account, "shrink-0")}>
          Create your pharmacy account
        </Link>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-6 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between lg:px-12">
        <p>Ontario Minor Ailments CDST · For Ontario pharmacists</p>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/terms" className="underline-offset-4 hover:text-foreground hover:underline">
            Terms of Service
          </Link>
          <Link href="/privacy" className="underline-offset-4 hover:text-foreground hover:underline">
            Privacy Policy
          </Link>
          <p>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </footer>
  )
}
