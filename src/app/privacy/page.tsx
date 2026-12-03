import Link from "next/link"
import { LEGAL_EFFECTIVE_DATE, LEGAL_VERSION } from "@/lib/legal"

export const metadata = {
  title: "Privacy Policy — Ontario Minor Ailments CDST",
  description:
    "Privacy Policy and Ontario PHIPA alignment for Ontario Minor Ailments CDST.",
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-12 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Privacy Policy
            </h1>
            <p className="text-sm text-muted-foreground">
              Effective {LEGAL_EFFECTIVE_DATE} · Version {LEGAL_VERSION}
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-muted-foreground underline underline-offset-4 hover:text-foreground">
              Home
            </Link>
            <Link href="/signup" className="font-medium text-primary underline underline-offset-4">
              Create account
            </Link>
          </div>
        </div>

        <section className="rounded-xl border border-primary/30 bg-primary/5 p-5 space-y-2">
          <h2 className="text-base font-bold text-foreground">
            Zero-Server-PHI Architecture
          </h2>
          <p className="text-sm leading-relaxed text-foreground">
            Patient Personal Health Information (PHI) entered during minor ailment assessments, prescription adaptations/renewals, MedsCheck workflows, or vaccination records is <strong>processed locally in your browser</strong> to generate printable PDFs and is <strong>not stored on our servers</strong>.
          </p>
        </section>

        <div className="space-y-6 text-sm leading-relaxed text-foreground">
          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">1. Roles Under Ontario PHIPA</h2>
            <p className="text-muted-foreground">
              Under Ontario&apos;s <em>Personal Health Information Protection Act, 2004</em> (PHIPA), the pharmacy and prescribing pharmacist act as the <strong>Health Information Custodian (HIC)</strong> (or its authorized agent) and remain responsible for the custody, control, retention, and safeguarding of patient health records. The Service is designed as a stateless client-side documentation tool so you retain full control over patient PHI inside your own pharmacy systems.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">2. Patient Health Information (PHI)</h2>
            <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
              <li>Patient names, dates of birth, addresses, clinical symptoms, medications, and signatures entered into assessment or documentation wizards stay in browser memory only and are discarded when you leave or refresh the page.</li>
              <li>PDFs are generated locally in your browser.</li>
              <li>Server audit logs record non-identifying operational metadata only (such as event type, timestamp, user ID, pharmacy ID, and cryptographic SHA-256 document fingerprints) and never store patient identifiers.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">3. Account &amp; Pharmacy Information We Collect</h2>
            <p className="text-muted-foreground">
              To authenticate your account and print pharmacy/prescriber headers on your forms, we collect and store:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
              <li><strong>Pharmacist account details:</strong> full name, work email address, OCP licence/registration number, province, and terms-acceptance timestamp/version.</li>
              <li><strong>Pharmacy details:</strong> pharmacy name, street address, city, postal code, phone number, fax number, and subscription status.</li>
              <li><strong>Security &amp; audit logs:</strong> sign-ins, team invitations, and zero-PHI document-generation events for accountability and security monitoring.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">4. Infrastructure &amp; Sub-processors</h2>
            <p className="text-muted-foreground">
              Account, pharmacy, and zero-PHI audit data are hosted on Supabase in the <strong>Canada (Central) — Montreal (`ca-central-1`)</strong> region. Application hosting is provided by Vercel, and subscription billing is processed by Polar. We do not sell your data, show third-party advertising, or use patient data to train AI models.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">5. Security Safeguards</h2>
            <p className="text-muted-foreground">
              We use HTTPS/TLS encryption in transit, encryption at rest for stored account data, PostgreSQL Row Level Security (RLS) isolating each pharmacy&apos;s account data, and append-only audit logging. As the HIC, you are responsible for securing the pharmacy workstation/tablet, locking unattended screens, and protecting printed or downloaded PDFs.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">6. Record Retention &amp; Access Rights</h2>
            <p className="text-muted-foreground">
              Because patient PHI is not stored on our servers, you must print, save, or scan generated prescriptions and notifications into your Pharmacy Management System (PMS) or permanent patient chart in accordance with OCP record-retention rules. You may update your pharmacist/pharmacy profile information at any time in Settings or request account removal. See also our{" "}
              <Link href="/terms" className="font-medium text-primary underline underline-offset-4">
                Terms of Service
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
