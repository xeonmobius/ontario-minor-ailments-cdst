import { notFound } from "next/navigation"
import { getAilmentBySlug } from "@/lib/ailments"
import { WizardContainer } from "@/components/wizard/wizard-container"
import { PageShell } from "@/components/page-shell"
import { requireAuth } from "@/lib/auth-guards"
import { loadPharmacyDefaults } from "@/lib/pharmacy-context"
import { getSignatureAction } from "@/lib/signature-actions"

export default async function AssessPage({
  params,
}: {
  params: Promise<{ ailment: string }>
}) {
  const profile = await requireAuth()
  const { ailment: slug } = await params
  const ailment = getAilmentBySlug(slug)

  if (!ailment) {
    notFound()
  }

  // Pharmacy defaults and signature credential are independent — fetch in
  // parallel (each is a network round trip to Supabase).
  const [pharmacyDefaults, enrolledSignature] = await Promise.all([
    loadPharmacyDefaults(profile),
    getSignatureAction(),
  ])

  return (
    <PageShell>
      <WizardContainer ailment={ailment} pharmacy={pharmacyDefaults} enrolledSignature={enrolledSignature} />
    </PageShell>
  )
}
