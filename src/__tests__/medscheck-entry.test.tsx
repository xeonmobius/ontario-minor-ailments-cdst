import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import Home from "@/app/assess/page"

vi.mock("@/components/ailment-grid", () => ({ AilmentGrid: () => <div>ailments</div> }))
vi.mock("@/components/adaptation-entry", () => ({ RenewalEntry: () => null, AdaptationEntry: () => null }))
vi.mock("@/components/onboarding/welcome-card", () => ({ WelcomeCard: () => null }))
vi.mock("@/components/vaccination-entry", () => ({ VaccinationEntry: () => <div>vaccinations</div> }))
vi.mock("@/components/medscheck-entry", () => ({ MedsCheckEntry: () => <div>medscheck tile</div> }))
vi.mock("@/components/app-shell", () => ({ AppShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }))
vi.mock("@/lib/pharmacy-context", () => ({
  loadPharmacyContext: async () => ({ profile: { id: "u1" }, pharmacyName: null, memberships: [] }),
}))

describe("dashboard MedsCheck tile", () => {
  it("is not shown while the feature cannot fill all four ministry forms", async () => {
    render(await Home())
    expect(screen.queryByText("medscheck tile")).toBeNull()
  })
})
