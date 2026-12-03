import Link from "next/link"
import { LEGAL_EFFECTIVE_DATE, LEGAL_VERSION } from "@/lib/legal"

export const metadata = {
  title: "Terms of Service — Ontario Minor Ailments CDST",
  description:
    "Terms of Service and Clinical Responsibility Notice for Ontario pharmacists using the Minor Ailments CDST.",
}

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-12 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Terms of Service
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
            Clinical Responsibility Summary (Read Carefully)
          </h2>
          <p className="text-sm leading-relaxed text-foreground">
            Ontario Minor Ailments CDST (&ldquo;the Service&rdquo;) is a <strong>clinical decision support and documentation aid only</strong>. It does not practice pharmacy or medicine, does not replace your independent professional judgement, and does not verify patient allergies, drug interactions, pregnancy/lactation status, or dispensing history. <strong>The licensed Ontario pharmacist is the last line of defense and remains solely responsible and liable</strong> for every patient assessment, Pharmacy Management System (PMS) check, clinical decision, and prescription issued or signed.
          </p>
        </section>

        <div className="space-y-6 text-sm leading-relaxed text-foreground">
          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">1. Decision Support Only — Not Medical or Pharmacy Advice</h2>
            <p className="text-muted-foreground">
              The Service provides structured clinical intake checklists, reference dosing options, and printable document templates aligned with Ontario Regulation 256/24 and Ontario College of Pharmacists (OCP) standards. All outputs, prompts, red-flag screens, and generated documents are strictly informational and administrative. Nothing in the Service constitutes medical advice, clinical diagnosis, or an authorization to prescribe.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">2. Pharmacist Sole Responsibility &amp; Independent Clinical Judgement</h2>
            <p className="text-muted-foreground">
              By creating an account or using the Service, you represent and agree that you are solely responsible for:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
              <li>Exercising independent professional judgement in accordance with the <em>Pharmacy Act, 1991</em>, O. Reg. 256/24, and OCP Standards of Practice.</li>
              <li>Independently verifying all patient information, allergies, intolerances, current medications, drug interactions, renal/hepatic function, and pregnancy or lactation status in your Pharmacy Management System (PMS) before prescribing or adapting any therapy.</li>
              <li>Independently verifying every drug name, strength, dose, regimen, duration, quantity, refill count, and clinical rationale on every generated PDF before signing with a pen, dispensing, or faxing to a prescriber or primary care provider.</li>
              <li>Obtaining and documenting informed patient (or substitute decision-maker) consent and maintaining complete patient records in your pharmacy&apos;s permanent record system as required by OCP.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">3. Authorized Users</h2>
            <p className="text-muted-foreground">
              The Service is intended exclusively for licensed pharmacists in good standing with the Ontario College of Pharmacists (and authorized pharmacy owners/team members acting under their supervision). You must keep your login credentials confidential and ensure your OCP registration/licence number in your profile is accurate.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">4. Acceptable Use &amp; Account Suspension</h2>
            <p className="text-muted-foreground">
              You agree not to misuse the Service. In particular, you must not:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
              <li>Share login credentials or issue, sign, or generate prescriptions under another pharmacist&apos;s account or OCP licence number.</li>
              <li>Use the Service to prescribe or adapt therapy if you are not an active OCP-licensed pharmacist practicing within Ontario Regulation 256/24 scope.</li>
              <li>Enter patient Personal Health Information (PHI) into non-clinical account, profile, or pharmacy settings fields.</li>
              <li>Scrape, copy, resell, reverse-engineer, or redistribute the clinical protocols or software, or bypass beta, subscription, or access controls.</li>
            </ul>
            <p className="text-muted-foreground">
              We may suspend or terminate access immediately, without prior notice, if we reasonably believe these rules or applicable pharmacy regulations have been violated.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">5. Disclaimer of Warranties</h2>
            <p className="text-muted-foreground">
              To the maximum extent permitted by applicable law, the Service is provided on an <strong>&ldquo;AS IS&rdquo;</strong> and <strong>&ldquo;AS AVAILABLE&rdquo;</strong> basis, without warranties of any kind, whether express, implied, or statutory, including implied warranties of merchantability, fitness for a particular purpose, non-infringement, or clinical accuracy. Clinical guidelines, Ontario regulations, and drug monographs change over time; the operator does not warrant that the Service reflects the most recent regulatory or clinical updates at every moment.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">6. Limitation of Liability</h2>
            <p className="text-muted-foreground">
              To the maximum extent permitted by the laws of Ontario and Canada, in no event shall the operator, its founders, developers, affiliates, or licensors be liable for any direct, indirect, incidental, special, consequential, exemplary, or punitive damages — including, without limitation, patient injury, adverse drug events, prescribing or dispensing errors, clinical outcomes, regulatory complaints, loss of licence, or loss of profits — arising out of or relating to your use of or inability to use the Service, even if advised of the possibility of such damages.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">7. Indemnification</h2>
            <p className="text-muted-foreground">
              You and your pharmacy agree to indemnify, defend, and hold harmless the operator and its affiliates from and against any claims, demands, regulatory investigations, damages, liabilities, losses, and legal fees arising out of: (a) any clinical assessment, prescription, adaptation, renewal, vaccination, or patient care decision made by you or your pharmacy staff; (b) your failure to perform required PMS or clinical checks; or (c) your breach of these Terms or applicable Ontario or federal laws.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">8. Governing Law</h2>
            <p className="text-muted-foreground">
              These Terms are governed by and construed in accordance with the laws of the Province of Ontario and the federal laws of Canada applicable therein, without regard to conflict-of-law principles. Any dispute shall be resolved exclusively in the courts of Ontario.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight">9. Changes &amp; Legal Notice</h2>
            <p className="text-muted-foreground">
              We may update these Terms from time to time by posting a new effective date and version. Continued use of the Service after an update constitutes acceptance of the revised Terms. See also our{" "}
              <Link href="/privacy" className="font-medium text-primary underline underline-offset-4">
                Privacy Policy
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
