import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import type { ReactNode } from "react"
import { render, cleanup, fireEvent } from "@testing-library/react"
import type { PharmacistSignature, PharmacistSigningState } from "@/types"

// Hoist the pad stub so the hoisted next/dynamic mock can reference it.
const { SignaturePadStub } = vi.hoisted(() => ({
  SignaturePadStub: vi.fn<(props: { onChange: (d: string | null) => void }) => ReactNode>(),
}))

vi.mock("next/dynamic", () => ({ default: () => SignaturePadStub }))
// The panel fires progressive inline enrollment; stub it to a no-op resolve.
vi.mock("@/lib/signature-actions", () => ({
  enrollSignatureAction: vi.fn().mockResolvedValue({ ok: true }),
}))

import { PharmacistSignaturePanel } from "@/components/signature/pharmacist-signature-panel"
import { PHARMACIST_ATTESTATION_VERSION } from "@/lib/signature/attestation"

const ENROLLED: PharmacistSignature = {
  id: "sig-1",
  pharmacistId: "u1",
  signatureDataUrl: "data:image/png;base64,eW5vbGljaw==",
  enrolledAt: "2026-06-24T00:00:00.000Z",
  attestationVersion: PHARMACIST_ATTESTATION_VERSION,
}

function check(container: HTMLElement, id: string) {
  const el = container.querySelector(`#${id}`) as HTMLElement
  fireEvent.click(el)
}

interface RenderOpts {
  enrolled?: PharmacistSignature | null
  license?: string | null
  documentType?: "prescription" | "referral"
}

function renderPanel(
  onChange: (s: PharmacistSigningState | null) => void,
  opts: RenderOpts = {},
) {
  return render(
    <PharmacistSignaturePanel
      enrolled={opts.enrolled ?? null}
      pharmacistName="Dr. Pat"
      license={opts.license ?? "12345"}
      documentType={opts.documentType ?? "prescription"}
      value={null}
      onChange={onChange}
    />,
  )
}

describe("PharmacistSignaturePanel", () => {
  beforeEach(() => {
    SignaturePadStub.mockReset()
    SignaturePadStub.mockImplementation(() => null)
  })
  afterEach(cleanup)

  it("enrolled mode: emits null until the attestation is checked, then emits a valid state with the enrolled stroke", () => {
    const onChange = vi.fn()
    const { container } = renderPanel(onChange, { enrolled: ENROLLED })
    expect(onChange).toHaveBeenLastCalledWith(null)

    check(container, "pharmacist-attest")
    const last = onChange.mock.calls.at(-1)?.[0] as PharmacistSigningState | null
    expect(last).not.toBeNull()
    expect(last!.attested).toBe(true)
    // Pen flow: no stroke is captured or stamped; the printed document is signed by hand.
    expect(last!.signatureDataUrl).toBeNull()
    expect(last!.attestationVersion).toBe(PHARMACIST_ATTESTATION_VERSION)
    expect(last!.signedAt).not.toBeNull()
  })

  it("renders the rendered attestation text containing the license and documentType", () => {
    const onChange = vi.fn()
    const { container } = renderPanel(onChange, { enrolled: ENROLLED, license: "777", documentType: "referral" })
    const text = container.textContent ?? ""
    expect(text).toContain("registration #777")
    expect(text).toContain("referral")
    expect(text).toContain("256/24")
  })

  it("unenrolled mode: attestation alone is valid with no stroke, and nothing is enrolled", () => {
    const onChange = vi.fn()
    const { container, getByText } = renderPanel(onChange, { enrolled: null })
    expect(onChange).toHaveBeenLastCalledWith(null)

    expect(getByText(/On-screen signatures are disabled/)).toBeInTheDocument()
    check(container, "pharmacist-attest")
    const last = onChange.mock.calls.at(-1)?.[0] as PharmacistSigningState | null
    expect(last).not.toBeNull()
    expect(last!.signatureDataUrl).toBeNull()
    expect(last!.attested).toBe(true)
  })

  it("offers no capture controls while on-screen signatures are disabled", () => {
    const onChange = vi.fn()
    const { container } = renderPanel(onChange, { enrolled: null })
    expect(container.querySelector("[data-testid='stub-sig']")).toBeNull()
    expect(container.textContent).toContain("sign it with a pen")
  })

})
