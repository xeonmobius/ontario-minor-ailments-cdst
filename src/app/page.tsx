import type { Metadata } from "next"

import { LandingPage } from "@/components/landing/landing-page"

export const metadata: Metadata = {
  title: "Ontario Minor Ailments CDST",
  description:
    "Assess, prescribe and document Ontario's 19 minor ailments. The prescription and the letter to the patient's doctor come out ready to print and sign.",
}

// Static: the public landing page for everyone, signed in or not. The signed-in
// dashboard lives at /assess.
export default function Home() {
  return <LandingPage />
}
