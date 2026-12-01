"use client"

import { WizardShell } from "./wizard-shell"
import type { PharmacyDefaults } from "@/types"

export function RenewalWizard({ pharmacy }: { pharmacy: PharmacyDefaults | null }) {
  return <WizardShell pharmacy={pharmacy} serviceType="renewal" />
}
