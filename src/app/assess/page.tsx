import { AilmentGrid } from "@/components/ailment-grid"
import { AdaptationEntry, RenewalEntry } from "@/components/adaptation-entry"
import { MedsCheckEntry } from "@/components/medscheck-entry"
import { WelcomeCard } from "@/components/onboarding/welcome-card"
import { VaccinationEntry } from "@/components/vaccination-entry"
import { AppShell } from "@/components/app-shell"
import { MEDSCHECK_READY } from "@/lib/medscheck/feature-flag"
import { loadPharmacyContext } from "@/lib/pharmacy-context"

// The signed-in home: the ailment dashboard. `/` is the public landing page.
export default async function AssessHome() {
  const { profile, pharmacyName, memberships } = await loadPharmacyContext()

  return (
    <AppShell
      title="Ontario Minor Ailments"
      subtitle="Clinical Decision Support Tool"
      leading={
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-sm font-bold tracking-tight text-primary-foreground">
          Rx
        </div>
      }
      footer="Ontario Minor Ailment Prescribing — For pharmacist use only"
      profile={profile}
      pharmacyName={pharmacyName}
      memberships={memberships}
    >
      <WelcomeCard
        userId={profile.id}
        hasLicence={Boolean(profile.provincialLicense)}
      />
      <AilmentGrid />
      <div className="mt-8">
        <RenewalEntry />
        <AdaptationEntry />
      </div>
      <div className="mt-8">
        <VaccinationEntry />
      </div>
      {MEDSCHECK_READY ? (
        <div className="mt-8">
          <MedsCheckEntry />
        </div>
      ) : null}
    </AppShell>
  )
}
