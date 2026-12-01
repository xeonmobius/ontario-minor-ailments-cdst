"use client"

import { WizardShell } from "./wizard-shell"
import type { PharmacyDefaults } from "@/types"

export function AdaptationWizard({ pharmacy }: { pharmacy: PharmacyDefaults | null }) {
  return <WizardShell pharmacy={pharmacy} serviceType="adaptation" />
}
