import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { AppSidebar, MobileNavButton } from "@/components/app-sidebar"

const mockUsePathname = vi.fn<() => string>()

vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}))

describe("AppSidebar", () => {
  afterEach(() => {
    cleanup()
    mockUsePathname.mockReset()
  })

  it("renders Assessments & Prescribing and Incident Reporting links", () => {
    mockUsePathname.mockReturnValue("/assess")
    render(<AppSidebar />)

    const assessLink = screen.getByRole("link", { name: /assessments & prescribing/i })
    const incidentsLink = screen.getByRole("link", { name: /incident reporting/i })

    expect(assessLink).toHaveAttribute("href", "/assess")
    expect(incidentsLink).toHaveAttribute("href", "/incidents")
  })

  it.each(["/assess", "/assess/acne", "/vaccinate", "/vaccinate/influenza", "/adapt", "/renew"])(
    "marks Assessments & Prescribing active on %s",
    (pathname) => {
      mockUsePathname.mockReturnValue(pathname)
      render(<AppSidebar />)

      expect(screen.getByRole("link", { name: /assessments & prescribing/i })).toHaveAttribute(
        "aria-current",
        "page",
      )
      expect(screen.getByRole("link", { name: /incident reporting/i })).not.toHaveAttribute(
        "aria-current",
      )
    },
  )

  it("marks Incident Reporting active on /incidents", () => {
    mockUsePathname.mockReturnValue("/incidents")
    render(<AppSidebar />)

    expect(screen.getByRole("link", { name: /incident reporting/i })).toHaveAttribute(
      "aria-current",
      "page",
    )
    expect(screen.getByRole("link", { name: /assessments & prescribing/i })).not.toHaveAttribute(
      "aria-current",
    )
  })
})

describe("MobileNavButton", () => {
  afterEach(() => {
    cleanup()
    mockUsePathname.mockReset()
  })

  it("opens the mobile navigation drawer and closes via close button or Escape", () => {
    mockUsePathname.mockReturnValue("/assess")
    render(<MobileNavButton />)

    const openButton = screen.getByRole("button", { name: /open navigation/i })
    expect(openButton).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByRole("dialog", { name: /primary navigation/i })).toBeNull()

    fireEvent.click(openButton)
    expect(openButton).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByRole("dialog", { name: /primary navigation/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /close navigation/i }))
    expect(screen.queryByRole("dialog", { name: /primary navigation/i })).toBeNull()

    fireEvent.click(openButton)
    expect(screen.getByRole("dialog", { name: /primary navigation/i })).toBeInTheDocument()

    fireEvent.keyDown(window, { key: "Escape" })
    expect(screen.queryByRole("dialog", { name: /primary navigation/i })).toBeNull()
  })
})
