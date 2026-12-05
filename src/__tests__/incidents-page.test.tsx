import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import IncidentsPage from "@/app/incidents/page"

vi.mock("@/components/app-shell", () => ({
  AppShell: ({
    title,
    children,
  }: {
    title: string
    children: React.ReactNode
  }) => (
    <main>
      <h1>{title}</h1>
      {children}
    </main>
  ),
}))

vi.mock("@/lib/pharmacy-context", () => ({
  loadPharmacyContext: async () => ({
    profile: { id: "u1", activeRole: "owner" },
    pharmacyName: "Test Pharmacy",
    memberships: [],
  }),
}))

vi.mock("@/lib/incidents/queries", () => ({
  listIncidents: async () => [],
}))

vi.mock("next/navigation", () => ({
  usePathname: () => "/incidents",
}))

describe("IncidentsPage", () => {
  afterEach(cleanup)

  it("renders the Incident Reporting hub, navigation tabs, and Record Event link", async () => {
    render(await IncidentsPage())

    expect(screen.getByRole("heading", { name: "Incident Reporting" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "CQI Action Plans" })).toHaveAttribute(
      "href",
      "/incidents/cqi",
    )
    expect(screen.getByRole("link", { name: "Quarterly Meetings" })).toHaveAttribute(
      "href",
      "/incidents/meetings",
    )
    expect(screen.getByRole("link", { name: "Safety Self-Assessments" })).toHaveAttribute(
      "href",
      "/incidents/ssa",
    )
    expect(screen.getByRole("link", { name: /record event/i })).toHaveAttribute(
      "href",
      "/incidents/new",
    )
    expect(screen.getByRole("link", { name: /export json/i })).toBeInTheDocument()
  })
})
